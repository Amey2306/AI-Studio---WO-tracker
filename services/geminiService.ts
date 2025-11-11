
import { GoogleGenAI, Chat, Type, FunctionDeclaration, GenerateContentResponse } from "@google/genai";
import { Project, ProjectUpdateAction, EstimateWO } from '../types';

const API_KEY = process.env.API_KEY;

if (!API_KEY) {
  throw new Error("API_KEY environment variable not set.");
}

const ai = new GoogleGenAI({ apiKey: API_KEY });
let chat: Chat | null = null;

const addEstimateToProjectFunctionDeclaration: FunctionDeclaration = {
  name: 'addEstimateToProject',
  description: 'Adds a new estimate and/or work order to a specific project.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      projectName: {
        type: Type.STRING,
        description: 'The exact name of the project to add the estimate to.',
      },
      estimateNo: { type: Type.STRING, description: 'The reference number for the new estimate.' },
      estAmount: { type: Type.NUMBER, description: 'The monetary value of the new estimate.' },
      woNo: { type: Type.STRING, description: 'The reference number for the work order, if available.' },
      woAmount: { type: Type.NUMBER, description: 'The monetary value of the work order, if available.' },
    },
    required: ['projectName'],
  },
};


export const startChat = (projects: Project[]) => {
  const projectContext = projects.map(p => {
    const totalWoReceived = p.estimates.reduce((acc, curr) => acc + (curr.woAmount || 0), 0);
    return `- ${p.name}: Budget=${p.plannedBudget}, WO Received=${totalWoReceived}`;
  }).join('\n');

  chat = ai.chats.create({
    model: 'gemini-2.5-flash',
    config: {
        systemInstruction: `You are an expert financial analyst for project management.
You can answer questions about the projects and perform actions to update them by adding new estimates.
When asked to perform an action, use the available tools.
When answering general questions, be concise and helpful.
Current Project Data:
${projectContext}
`,
    }
  });
};

export const sendMessageToChat = async (message: string, projects: Project[]): Promise<string> => {
  if (!chat) {
    startChat(projects);
  }
  
  try {
    const response = await chat!.sendMessage({ message });
    return response.text;
  } catch (error) {
    console.error("Error sending message to chat:", error);
    return "Sorry, I encountered an error. Please try again.";
  }
};


export const processActionWithGemini = async (prompt: string, projects: Project[]): Promise<ProjectUpdateAction> => {
    try {
        const projectContext = projects.map(p => p.name).join(', ');
        const fullPrompt = `Based on the user request, call the necessary function to update the project data.
        Available projects: ${projectContext}.
        User request: "${prompt}"`;

        const response: GenerateContentResponse = await ai.models.generateContent({
            model: 'gemini-2.5-pro',
            contents: fullPrompt,
            config: {
                tools: [{ functionDeclarations: [addEstimateToProjectFunctionDeclaration] }],
            },
        });
        
        const functionCalls = response.functionCalls;
        
        if (functionCalls && functionCalls.length > 0) {
            const call = functionCalls[0];
            if (call.name === 'addEstimateToProject' && call.args) {
                const { projectName, ...newEstimate } = call.args;
                
                if (typeof projectName === 'string') {
                    const validProject = projects.some(p => p.name.toLowerCase() === projectName.toLowerCase());
                    if (validProject) {
                         return {
                            command: 'ADD_ESTIMATE',
                            payload: {
                                projectName,
                                newEstimate: newEstimate as Partial<Omit<EstimateWO, 'id'>>
                            }
                        };
                    } else {
                        return { command: 'NO_OP', payload: { reason: `Project '${projectName}' not found.` } };
                    }
                }
            }
        }

        return { command: 'NO_OP', payload: { reason: 'I was unable to determine an action from your request.' } };

    } catch (error) {
        console.error("Error processing action with Gemini:", error);
        return { command: 'NO_OP', payload: { reason: 'An API error occurred.' } };
    }
};
