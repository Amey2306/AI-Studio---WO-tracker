
import React, { useState, useCallback, useEffect } from 'react';
import { Project, ProjectUpdateAction, EstimateWO } from './types';
import ProjectTable from './components/ProjectTable';
import Chatbot from './components/Chatbot';
import { startChat } from './services/geminiService';

const initialProjects: Project[] = [
    { id: '1', name: 'Godrej City', plannedBudget: 3064936, estimates: [] },
    { id: '2', name: 'Godrej Horizon', plannedBudget: 6473143, estimates: [] },
    { id: '3', name: 'Godrej Five Gardens', plannedBudget: 590000, estimates: [] },
    { id: '4', name: 'Verdania Estate, Mangliya', plannedBudget: 2360000, estimates: [] },
    { id: '5', name: 'Godrej Nurture', plannedBudget: 4100500, estimates: [] },
    { id: '6', name: 'Godrej Reserve', plannedBudget: 15796520, estimates: [] },
    { id: '7', name: 'Godrej Skyshore Versova', plannedBudget: 1123810, estimates: [] },
    { id: '8', name: 'Godrej Eternal Palms Sanpada', plannedBudget: 4158096, estimates: [] },
    { id: '9', name: 'Godrej Avenue Eleven', plannedBudget: 2022859, estimates: [
        { id: 'est-9-1', estimateNo: 'EST/DI/GODR15/43', estAmount: 2022859, woNo: '', woAmount: 2022859 }
    ]},
    { id: '10', name: 'Godrej Worli', plannedBudget: 19666667, estimates: [
        { id: 'est-10-1', estimateNo: 'EST/DI/EMBE01/1', estAmount: 2636000, woNo: 'SO-00032', woAmount: 2636000 }
    ]},
    { id: '11', name: 'Godrej Bliss', plannedBudget: 3531150, estimates: [
        { id: 'est-11-1', estimateNo: 'EST/DI/SHIV01/21 (v2)', estAmount: 3531150, woNo: '', woAmount: 3531150 }
    ]},
    { id: '12', name: 'Godrej Vistas', plannedBudget: 1685714, estimates: [] },
];

function App() {
  const [projects, setProjects] = useState<Project[]>(initialProjects);

  useEffect(() => {
    // Initialize/update the chat service with project context whenever projects change
    startChat(projects);
  }, [projects]);
  
  const handleUpdateProject = (updatedProject: Project) => {
    setProjects(prevProjects => 
      prevProjects.map(p => p.id === updatedProject.id ? updatedProject : p)
    );
  };

  const handleDeleteProject = (idToDelete: string) => {
    setProjects(prevProjects => prevProjects.filter(p => p.id !== idToDelete));
  };
  
  const handleGeminiAction = useCallback((action: ProjectUpdateAction) => {
    if (action.command === 'ADD_ESTIMATE') {
      const { projectName, newEstimate } = action.payload;
      setProjects(prevProjects =>
        prevProjects.map(p => {
          if (p.name.toLowerCase() === projectName.toLowerCase()) {
            const newEstimateWithId: EstimateWO = {
              id: crypto.randomUUID(),
              ...newEstimate,
            };
            return { ...p, estimates: [...p.estimates, newEstimateWithId] };
          }
          return p;
        })
      );
    } else {
      console.log("No operation performed:", action.payload.reason);
    }
  }, []);

  return (
    <div className="min-h-screen bg-slate-900 p-4 sm:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto">
        <header className="mb-8">
          <h1 className="text-3xl font-bold text-white tracking-tight">
            Work Order Performance Tracker
          </h1>
          <p className="text-slate-400 mt-1">FY 25-26 Q3 MMR Performance Tracker</p>
        </header>

        <main>
          <ProjectTable
            projects={projects}
            onUpdateProject={handleUpdateProject}
            onDeleteProject={handleDeleteProject}
          />
        </main>
      </div>
      <Chatbot projects={projects} onAction={handleGeminiAction} />
    </div>
  );
}

export default App;
