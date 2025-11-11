
import React, { useState, useEffect } from 'react';
import { Project, EstimateWO } from '../types';
import { ChevronDownIcon } from './icons';

interface ProjectTableProps {
  projects: Project[];
  onUpdateProject: (project: Project) => void;
  onDeleteProject: (id: string) => void;
}

const formatCurrency = (amount: number | undefined) => {
  if (amount === undefined || amount === null) return '-';
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 0 }).format(amount);
};

const getStatus = (totalWoReceived: number, plannedBudget: number) => {
    if (plannedBudget <= 0) {
      return { text: 'N/A', color: 'bg-slate-500', textColor: 'text-white' };
    }
    const completion = (totalWoReceived / plannedBudget) * 100;
    if (completion >= 100) {
      return { text: 'Funded', color: 'bg-sky-500', textColor: 'text-white' };
    }
    if (completion > 70) {
      return { text: 'On Track', color: 'bg-green-500', textColor: 'text-white' };
    }
    if (completion > 30) {
      return { text: 'At Risk', color: 'bg-amber-500', textColor: 'text-white' };
    }
    return { text: 'Delayed', color: 'bg-red-600', textColor: 'text-white' };
};

const EstimateRow: React.FC<{
    estimate: EstimateWO;
    onUpdate: (estimate: EstimateWO) => void;
    onDelete: () => void;
}> = ({ estimate, onUpdate, onDelete }) => {
    const [isEditing, setIsEditing] = useState(false);
    const [data, setData] = useState(estimate);

    useEffect(() => {
        setData(estimate);
    }, [estimate]);

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        const isNumeric = ['estAmount', 'woAmount'].includes(name);
        setData(prev => ({ ...prev, [name]: isNumeric ? (value === '' ? undefined : Number(value)) : value }));
    };

    const handleSave = () => {
        onUpdate(data);
        setIsEditing(false);
    };

    const handleCancel = () => {
        setData(estimate);
        setIsEditing(false);
    }

    if (isEditing) {
        return (
            <tr className="bg-slate-700/50">
                <td className="p-2"><input type="text" name="estimateNo" value={data.estimateNo || ''} onChange={handleInputChange} className="bg-slate-900 border border-slate-600 rounded px-2 py-1 w-full text-sm"/></td>
                <td className="p-2"><input type="number" name="estAmount" value={data.estAmount || ''} onChange={handleInputChange} className="bg-slate-900 border border-slate-600 rounded px-2 py-1 w-full text-sm text-right"/></td>
                <td className="p-2"><input type="text" name="woNo" value={data.woNo || ''} onChange={handleInputChange} className="bg-slate-900 border border-slate-600 rounded px-2 py-1 w-full text-sm"/></td>
                <td className="p-2"><input type="number" name="woAmount" value={data.woAmount || ''} onChange={handleInputChange} className="bg-slate-900 border border-slate-600 rounded px-2 py-1 w-full text-sm text-right"/></td>
                <td className="p-2 w-32">
                    <div className="flex items-center justify-end gap-3">
                        <button onClick={handleSave} className="text-green-400 hover:text-green-300 font-semibold text-xs">Save</button>
                        <button onClick={handleCancel} className="text-slate-400 hover:text-slate-300 text-xs">Cancel</button>
                    </div>
                </td>
            </tr>
        );
    }

    return (
        <tr className="hover:bg-slate-700/20">
            <td className="p-2">{estimate.estimateNo || '-'}</td>
            <td className="p-2 text-right">{formatCurrency(estimate.estAmount)}</td>
            <td className="p-2">{estimate.woNo || '-'}</td>
            <td className="p-2 text-right">{formatCurrency(estimate.woAmount)}</td>
            <td className="p-2 w-32">
                <div className="flex items-center justify-end gap-3">
                    <button onClick={() => setIsEditing(true)} className="text-blue-400 hover:text-blue-300 text-xs">Edit</button>
                    <button onClick={onDelete} className="text-red-400 hover:text-red-300 text-xs">Delete</button>
                </div>
            </td>
        </tr>
    );
};

const EstimatesPanel: React.FC<{
    project: Project;
    onUpdateProject: (project: Project) => void;
}> = ({ project, onUpdateProject }) => {

    const handleAddNew = () => {
        const newEstimate: EstimateWO = { id: crypto.randomUUID(), estAmount: 0, woAmount: 0 };
        const updatedProject = { ...project, estimates: [...project.estimates, newEstimate] };
        onUpdateProject(updatedProject);
    };

    const handleUpdate = (updatedEstimate: EstimateWO) => {
        const updatedEstimates = project.estimates.map(e => e.id === updatedEstimate.id ? updatedEstimate : e);
        onUpdateProject({ ...project, estimates: updatedEstimates });
    };

    const handleDelete = (idToDelete: string) => {
        const updatedEstimates = project.estimates.filter(e => e.id !== idToDelete);
        onUpdateProject({ ...project, estimates: updatedEstimates });
    };

    return (
        <div className="bg-slate-800 p-4">
            <h4 className="text-sm font-semibold text-slate-300 mb-2">Estimates & Work Orders</h4>
            <div className="overflow-x-auto">
                <table className="w-full text-xs text-slate-300">
                    <thead className="text-slate-400 uppercase">
                        <tr>
                            <th className="p-2 text-left">Estimate No</th>
                            <th className="p-2 text-right">Est Amount</th>
                            <th className="p-2 text-left">WO No</th>
                            <th className="p-2 text-right">WO Amount</th>
                            <th className="p-2"></th>
                        </tr>
                    </thead>
                    <tbody>
                        {project.estimates.map(est => <EstimateRow key={est.id} estimate={est} onUpdate={handleUpdate} onDelete={() => handleDelete(est.id)} />)}
                    </tbody>
                </table>
            </div>
            <button onClick={handleAddNew} className="mt-3 bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold py-1.5 px-3 rounded-md transition-colors">
                + Add Estimate
            </button>
        </div>
    );
};


const ProjectRow: React.FC<{ 
  project: Project;
  onUpdateProject: (project: Project) => void;
  onDeleteProject: (id: string) => void; 
}> = ({ project, onUpdateProject, onDeleteProject }) => {
  const [isExpanded, setIsExpanded] = useState(false);

  const totalEstimateRaised = project.estimates.reduce((sum, e) => sum + (e.estAmount || 0), 0);
  const totalWoReceived = project.estimates.reduce((sum, e) => sum + (e.woAmount || 0), 0);
  const pendingAmount = project.plannedBudget - totalWoReceived;
  const pendingPercent = project.plannedBudget > 0 ? (pendingAmount / project.plannedBudget) * 100 : 0;
  
  const status = getStatus(totalWoReceived, project.plannedBudget);
  
  return (
    <>
      <tr className="border-b border-slate-700 hover:bg-slate-700/50 transition-colors">
        <td className="p-3 text-sky-400 font-semibold">{project.name}</td>
        <td className="p-3 text-center">
          <span className={`px-2.5 py-1 text-xs font-medium rounded-full ${status.color} ${status.textColor}`}>
              {status.text}
          </span>
        </td>
        <td className="p-3 text-right">{formatCurrency(project.plannedBudget)}</td>
        <td className="p-3 text-right">{formatCurrency(totalEstimateRaised)}</td>
        <td className="p-3 text-right">{formatCurrency(totalWoReceived)}</td>
        <td className={`p-3 text-right font-medium ${pendingAmount > 0 ? 'text-amber-400' : 'text-green-400'}`}>{formatCurrency(pendingAmount)}</td>
        <td className="p-3 text-right font-mono text-xs">{pendingAmount > 0 ? `(${pendingPercent.toFixed(1)}%)` : '-'}</td>
        <td className="p-3 w-32">
          <div className="flex items-center justify-end gap-3">
            <button onClick={() => onDeleteProject(project.id)} className="text-red-400 hover:text-red-300">Delete</button>
            <button onClick={() => setIsExpanded(!isExpanded)} className="p-1 rounded-full hover:bg-slate-600">
                <ChevronDownIcon className={`w-5 h-5 transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
            </button>
          </div>
        </td>
      </tr>
      {isExpanded && (
        <tr className="border-b border-slate-700 bg-slate-900/50">
            <td colSpan={8}>
                <EstimatesPanel project={project} onUpdateProject={onUpdateProject} />
            </td>
        </tr>
      )}
    </>
  );
};


const ProjectTable: React.FC<ProjectTableProps> = ({ projects, onUpdateProject, onDeleteProject }) => {
  return (
    <div className="bg-slate-800 rounded-lg shadow-xl overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm text-left text-slate-300">
          <thead className="text-xs text-slate-300 uppercase bg-slate-700/50">
            <tr>
              <th scope="col" className="p-3">Projects</th>
              <th scope="col" className="p-3 text-center">Status</th>
              <th scope="col" className="p-3 text-right">Planned Budget</th>
              <th scope="col" className="p-3 text-right">Total Estimate Raised</th>
              <th scope="col" className="p-3 text-right">Total WO Received</th>
              <th scope="col" className="p-3 text-right">Pending</th>
              <th scope="col" className="p-3 text-right">Pending %</th>
              <th scope="col" className="p-3"></th>
            </tr>
          </thead>
          <tbody>
            {projects.map(project => (
              <ProjectRow 
                key={project.id} 
                project={project}
                onUpdateProject={onUpdateProject}
                onDeleteProject={onDeleteProject}
              />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default ProjectTable;
