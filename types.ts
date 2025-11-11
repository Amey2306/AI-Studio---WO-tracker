
export interface EstimateWO {
  id: string;
  estimateNo?: string;
  estAmount?: number;
  woNo?: string;
  woAmount?: number;
}

export interface Project {
  id: string;
  name: string;
  plannedBudget: number;
  estimates: EstimateWO[];
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
}

export type ProjectUpdateAction = {
  command: 'ADD_ESTIMATE';
  payload: {
    projectName: string;
    newEstimate: Partial<Omit<EstimateWO, 'id'>>;
  };
} | {
  command: 'NO_OP';
  payload: {
    reason: string;
  }
};
