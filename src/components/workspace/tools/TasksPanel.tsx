"use client";
import React, { useState } from 'react';

import { ModelInterface, ModelPropertyInterface, TaskInterface } from '@/interfaces';
import { MetaDataInterface } from '@/interfaces';


interface TasksPanelProps {
  tasks: TaskInterface[];
  selectedTasks: Set<string>;
  onTaskSelect: (taskId: string, selected: boolean) => void;
  onSelectAll: (selected: boolean) => void;
  isGenerating?: boolean;
  models?: ModelInterface[];
  metadata?: MetaDataInterface;
  onAddTask?: (task: TaskInterface) => void;
  onRemoveTask?: (taskId: string) => void;
  onGenerateCode?: () => void;
}

// Mock Button component
const Button: React.FC<{
  onClick: () => void;
  disabled?: boolean;
  className?: string;
  children: React.ReactNode;
}> = ({ onClick, disabled, className, children }) => (
  <button
    onClick={onClick}
    disabled={disabled}
    className={`px-4 py-2 rounded font-medium transition-colors ${disabled
      ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
      : 'bg-blue-600 text-[var(--primaryText)] hover:bg-blue-700'
      } ${className}`}
  >
    {children}
  </button>
);

const TasksPanel: React.FC<TasksPanelProps> = ({
  tasks,
  selectedTasks,
  onTaskSelect,
  onSelectAll,
  isGenerating = false,
  models = [],
  metadata,
  onAddTask,
  onGenerateCode,
  onRemoveTask
}) => {
  const [activeTab, setActiveTab] = useState<'tasks' | 'models' | 'metadata'>('tasks');
  const [showAddModal, setShowAddModal] = useState(false);
  const [newTask, setNewTask] = useState<TaskInterface>({
    taskInterfaceID: '',
    category: '',
    businessFunction: '',
    technicalSpecification: '',
    domainExpertiseRequired: '',
    businessImpact: '',
    implementationComplexity: '',
    modelsInvolved: [],
    externalIntegrations: [],
    performanceRequirements: [],
    complianceConsiderations: []
  });

  // generation is handled globally from the workspace toolbar

  const handleAddTask = () => {
    if (!onAddTask) return;
    if (!newTask.taskInterfaceID.trim()) return;
    onAddTask({
      ...newTask,
      taskInterfaceID: newTask.taskInterfaceID.trim(),
    });
    setShowAddModal(false);
    setNewTask({
      taskInterfaceID: '',
      category: '',
      businessFunction: '',
      technicalSpecification: '',
      domainExpertiseRequired: '',
      businessImpact: '',
      implementationComplexity: '',
      modelsInvolved: [],
      externalIntegrations: [],
      performanceRequirements: [],
      complianceConsiderations: []
    });
  };

  // Tag component for array values
  const TagList: React.FC<{ items?: string[]; color?: string }> = ({ items = [], color = 'blue' }) => (
    <div className="flex flex-wrap gap-1">
      {items.map((item, idx) => (
        <span
          key={idx}
          className={`px-2 py-1 text-xs rounded-full bg-${color}-100 text-${color}-800 border border-${color}-200`}
        >
          {item}
        </span>
      ))}
    </div>
  );

  // ModelPropertyInterface badge component
  const PropertyBadge: React.FC<{ property: ModelPropertyInterface }> = ({ property }) => {
    const badges = [];

    if (property.required) badges.push({ text: 'Required', color: 'red' });
    if (property.unique) badges.push({ text: 'Unique', color: 'purple' });
    if (property.isArray) badges.push({ text: 'Array', color: 'green' });
    if (property.index) badges.push({ text: 'Indexed', color: 'yellow' });
    if (property.reference) badges.push({ text: `Ref: ${property.reference}`, color: 'indigo' });

    return (
      <div className="flex flex-wrap gap-1 mt-1">
        {badges.map((badge, idx) => (
          <span
            key={idx}
            className={`px-1.5 py-0.5 text-xs rounded bg-${badge.color}-100 text-${badge.color}-700`}
          >
            {badge.text}
          </span>
        ))}
      </div>
    );
  };

  const renderTasksTable = () => (
    <div className="overflow-x-auto">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={selectedTasks.size === tasks.length && tasks.length > 0}
            onChange={(e) => onSelectAll(e.target.checked)}
            className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
          />
          <span className="text-sm text-[var(--primaryText)]">
            Select All ({selectedTasks.size}/{tasks.length})
          </span>
        </div>
      </div>

      {tasks.length > 0 ? (
        <div className="bg-[var(--primaryBackground)] rounded-lg border border-gray-200 overflow-hidden">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Select</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Task ID</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Category</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Business Function</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Impact</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Complexity</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Models</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Integrations</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-[var(--primaryBackground)] divide-y divide-gray-200">
              {tasks.map((task) => {
                const isSelected = selectedTasks.has(task.taskInterfaceID);
                return (
                  <tr key={task.taskInterfaceID} className={isSelected ? 'bg-blue-50' : 'hover:bg-gray-50'}>
                    <td className="px-4 py-4">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={(e) => onTaskSelect(task.taskInterfaceID, e.target.checked)}
                        className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
                      />
                    </td>
                    <td className="px-4 py-4 text-sm font-medium text-gray-900">{task.taskInterfaceID}</td>
                    <td className="px-4 py-4 text-sm text-[var(--primaryText)]">
                      <span className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full">
                        {task.category}
                      </span>
                    </td>
                    <td className="px-4 py-4 text-sm text-[var(--primaryText)] max-w-xs truncate" title={task.businessFunction}>
                      {task.businessFunction}
                    </td>
                    <td className="px-4 py-4 text-sm text-[var(--primaryText)]">
                      <span className="px-2 py-1 bg-green-100 text-green-800 text-xs rounded-full">
                        {task.businessImpact}
                      </span>
                    </td>
                    <td className="px-4 py-4 text-sm text-[var(--primaryText)]">
                      <span className="px-2 py-1 bg-orange-100 text-orange-800 text-xs rounded-full">
                        {task.implementationComplexity}
                      </span>
                    </td>
                    <td className="px-4 py-4">
                      <TagList items={task.modelsInvolved} color="purple" />
                    </td>
                    <td className="px-4 py-4">
                      <TagList items={task.externalIntegrations} color="indigo" />
                    </td>
                    <td className="px-4 py-4">
                      {onRemoveTask && (
                        <button
                          onClick={() => onRemoveTask(task.taskInterfaceID)}
                          className="text-red-600 hover:text-red-800 text-sm"
                        >
                          Remove
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="text-center py-8">
          <p className="text-gray-500">No tasks extracted yet.</p>
          <p className="text-sm text-gray-400 mt-2">Paste your SRS in the left panel to get started.</p>
        </div>
      )}
    </div>
  );

  const renderModelsTable = () => (
    <div className="space-y-6">
      <h3 className="text-lg font-semibold text-[var(--primaryText)]">Extracted Models ({models.length})</h3>
      {models.length > 0 ? (
        models.map((model, index) => (
          <div key={index} className="bg-[var(--primaryBackground)] rounded-lg border border-gray-200 overflow-hidden">
            <div className="bg-gray-50 px-4 py-3 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <h4 className="text-md font-semibold text-[var(--primaryText)]">{model.name}</h4>
                <div className="flex items-center gap-2">
                  {model.options?.timestamps && (
                    <span className="px-2 py-1 bg-green-100 text-green-800 text-xs rounded-full">
                      Timestamps
                    </span>
                  )}
                </div>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">ModelPropertyInterface</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Type</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Attributes</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Constraints</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Default</th>
                  </tr>
                </thead>
                <tbody className="bg-[var(--primaryBackground)] divide-y divide-gray-200">
                  {model.properties.map((prop, propIndex) => (
                    <tr key={propIndex} className="hover:bg-gray-50">
                      <td className="px-4 py-4 text-sm font-medium text-gray-900">{prop.name}</td>
                      <td className="px-4 py-4 text-sm text-[var(--primaryText)]">
                        <span className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded font-mono">
                          {prop.type}
                        </span>
                      </td>
                      <td className="px-4 py-4">
                        <PropertyBadge property={prop} />
                      </td>
                      <td className="px-4 py-4 text-xs text-[var(--primaryText)]">
                        {prop.min !== undefined && <div>Min: {prop.min}</div>}
                        {prop.max !== undefined && <div>Max: {prop.max}</div>}
                        {prop.minLength !== undefined && <div>Min Length: {prop.minLength}</div>}
                        {prop.maxLength !== undefined && <div>Max Length: {prop.maxLength}</div>}
                        {prop.match && <div className="font-mono">Match: {prop.match}</div>}
                        {prop.enum && (
                          <div>
                            Enum: {Array.isArray(prop.enum) ? prop.enum.join(', ') : String(prop.enum)}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-4 text-sm text-[var(--primaryText)]">
                        {prop.default !== undefined && (
                          <span className="px-2 py-1 bg-gray-100 text-[var(--primaryText)] text-xs rounded font-mono">
                            {String(prop.default)}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ))
      ) : (
        <p className="text-gray-500 text-sm">No models extracted yet.</p>
      )}
    </div>
  );

  const renderMetadataTable = () => (
    <div className="space-y-6">
      <h3 className="text-lg font-semibold text-[var(--primaryText)]">System Configuration</h3>
      {metadata ? (
        <div className="space-y-4">
          {/* Core Configuration */}
          <div className="bg-[var(--primaryBackground)] rounded-lg border border-gray-200 overflow-hidden">
            <div className="bg-gray-50 px-4 py-3 border-b border-gray-200">
              <h4 className="text-md font-semibold text-[var(--primaryText)]">Core Settings</h4>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Setting</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Value</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                  </tr>
                </thead>
                <tbody className="bg-[var(--primaryBackground)] divide-y divide-gray-200">
                  <tr>
                    <td className="px-4 py-4 text-sm font-medium text-gray-900">Database Type</td>
                    <td className="px-4 py-4 text-sm text-[var(--primaryText)]">{metadata.databaseType}</td>
                    <td className="px-4 py-4">
                      <span className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full">Active</span>
                    </td>
                  </tr>
                  <tr>
                    <td className="px-4 py-4 text-sm font-medium text-gray-900">Storage Type</td>
                    <td className="px-4 py-4 text-sm text-[var(--primaryText)]">{metadata.storageType}</td>
                    <td className="px-4 py-4">
                      <span className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full">Active</span>
                    </td>
                  </tr>
                  <tr>
                    <td className="px-4 py-4 text-sm font-medium text-gray-900">Authentication</td>
                    <td className="px-4 py-4 text-sm text-[var(--primaryText)]">
                      {metadata.authentication ? 'Enabled' : 'Disabled'}
                    </td>
                    <td className="px-4 py-4">
                      <span className={`px-2 py-1 text-xs rounded-full ${metadata.authentication
                        ? 'bg-green-100 text-green-800'
                        : 'bg-red-100 text-red-800'
                        }`}>
                        {metadata.authentication ? 'Enabled' : 'Disabled'}
                      </span>
                    </td>
                  </tr>
                  <tr>
                    <td className="px-4 py-4 text-sm font-medium text-gray-900">File Storage</td>
                    <td className="px-4 py-4 text-sm text-[var(--primaryText)]">
                      {metadata.fileStorage ? 'Enabled' : 'Disabled'}
                    </td>
                    <td className="px-4 py-4">
                      <span className={`px-2 py-1 text-xs rounded-full ${metadata.fileStorage
                        ? 'bg-green-100 text-green-800'
                        : 'bg-red-100 text-red-800'
                        }`}>
                        {metadata.fileStorage ? 'Enabled' : 'Disabled'}
                      </span>
                    </td>
                  </tr>
                  <tr>
                    <td className="px-4 py-4 text-sm font-medium text-gray-900">Rate Limiter</td>
                    <td className="px-4 py-4 text-sm text-[var(--primaryText)]">
                      {metadata.rateLimiterEnabled ? 'Enabled' : 'Disabled'}
                    </td>
                    <td className="px-4 py-4">
                      <span className={`px-2 py-1 text-xs rounded-full ${metadata.rateLimiterEnabled
                        ? 'bg-green-100 text-green-800'
                        : 'bg-red-100 text-red-800'
                        }`}>
                        {metadata.rateLimiterEnabled ? 'Enabled' : 'Disabled'}
                      </span>
                    </td>
                  </tr>
                  <tr>
                    <td className="px-4 py-4 text-sm font-medium text-gray-900">CORS</td>
                    <td className="px-4 py-4 text-sm text-[var(--primaryText)]">
                      {metadata.corsEnabled ? 'Enabled' : 'Disabled'}
                    </td>
                    <td className="px-4 py-4">
                      <span className={`px-2 py-1 text-xs rounded-full ${metadata.corsEnabled
                        ? 'bg-green-100 text-green-800'
                        : 'bg-red-100 text-red-800'
                        }`}>
                        {metadata.corsEnabled ? 'Enabled' : 'Disabled'}
                      </span>
                    </td>
                  </tr>
                  <tr>
                    <td className="px-4 py-4 text-sm font-medium text-gray-900">WebSocket</td>
                    <td className="px-4 py-4 text-sm text-[var(--primaryText)]">
                      {metadata.websocketEnabled ? 'Enabled' : 'Disabled'}
                    </td>
                    <td className="px-4 py-4">
                      <span className={`px-2 py-1 text-xs rounded-full ${metadata.websocketEnabled
                        ? 'bg-green-100 text-green-800'
                        : 'bg-red-100 text-red-800'
                        }`}>
                        {metadata.websocketEnabled ? 'Enabled' : 'Disabled'}
                      </span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Authentication Methods */}
          {metadata.authentication && (
            <div className="bg-[var(--primaryBackground)] rounded-lg border border-gray-200 overflow-hidden">
              <div className="bg-gray-50 px-4 py-3 border-b border-gray-200">
                <h4 className="text-md font-semibold text-[var(--primaryText)]">Authentication Methods</h4>
              </div>
              <div className="p-4">
                <div className="flex gap-2">
                  {metadata.authenticationMethods.emailPassword && (
                    <span className="px-3 py-1 bg-blue-100 text-blue-800 text-sm rounded-full">Email/Password</span>
                  )}
                  {metadata.authenticationMethods.googleAuth && (
                    <span className="px-3 py-1 bg-red-100 text-red-800 text-sm rounded-full">Google Auth</span>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Rate Limiter Configuration */}
          {metadata.rateLimiterEnabled && metadata.rateLimiterConfig && (
            <div className="bg-[var(--primaryBackground)] rounded-lg border border-gray-200 overflow-hidden">
              <div className="bg-gray-50 px-4 py-3 border-b border-gray-200">
                <h4 className="text-md font-semibold text-[var(--primaryText)]">Rate Limiter Configuration</h4>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <tbody className="bg-[var(--primaryBackground)] divide-y divide-gray-200">
                    <tr>
                      <td className="px-4 py-3 text-sm font-medium text-gray-900">Window (ms)</td>
                      <td className="px-4 py-3 text-sm text-[var(--primaryText)]">{metadata.rateLimiterConfig.windowMs}</td>
                    </tr>
                    <tr>
                      <td className="px-4 py-3 text-sm font-medium text-gray-900">Max Requests</td>
                      <td className="px-4 py-3 text-sm text-[var(--primaryText)]">{metadata.rateLimiterConfig.maxRequests}</td>
                    </tr>
                    <tr>
                      <td className="px-4 py-3 text-sm font-medium text-gray-900">Max</td>
                      <td className="px-4 py-3 text-sm text-[var(--primaryText)]">{metadata.rateLimiterConfig.max}</td>
                    </tr>
                    {metadata.rateLimiterConfig.message && (
                      <tr>
                        <td className="px-4 py-3 text-sm font-medium text-gray-900">Custom Message</td>
                        <td className="px-4 py-3 text-sm text-[var(--primaryText)]">{metadata.rateLimiterConfig.message}</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* CORS Configuration */}
          {metadata.corsEnabled && metadata.corsConfig && (
            <div className="bg-[var(--primaryBackground)] rounded-lg border border-gray-200 overflow-hidden">
              <div className="bg-gray-50 px-4 py-3 border-b border-gray-200">
                <h4 className="text-md font-semibold text-[var(--primaryText)]">CORS Configuration</h4>
              </div>
              <div className="p-4 space-y-3">
                <div>
                  <label className="text-sm font-medium text-[var(--primaryText)]">Allowed Methods:</label>
                  <div className="mt-1">
                    <TagList items={metadata.corsConfig.allowedMethods} color="green" />
                  </div>
                </div>
                <div>
                  <label className="text-sm font-medium text-[var(--primaryText)]">Allowed Headers:</label>
                  <div className="mt-1">
                    <TagList items={metadata.corsConfig.allowedHeaders} color="purple" />
                  </div>
                </div>
                <div>
                  <label className="text-sm font-medium text-[var(--primaryText)]">Allowed Origins:</label>
                  <div className="mt-1">
                    <TagList items={metadata.corsConfig.allowedOrigins} color="indigo" />
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <span className="text-sm font-medium text-[var(--primaryText)]">Allow Credentials:</span>
                  <span className={`px-2 py-1 text-xs rounded-full ${metadata.corsConfig.allowCredentials
                    ? 'bg-green-100 text-green-800'
                    : 'bg-red-100 text-red-800'
                    }`}>
                    {metadata.corsConfig.allowCredentials ? 'Yes' : 'No'}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      ) : (
        <p className="text-gray-500 text-sm">No metadata extracted yet.</p>
      )}
    </div>
  );

  return (
    <div className="h-full flex flex-col bg-[var(--primaryBackground)] border-r border-gray-200">
      <div className="p-4 border-b border-gray-200">
        <h2 className="text-lg font-semibold text-[var(--primaryText)] mb-2">Extracted Data</h2>
        <div className="flex gap-2 mb-3 items-center">
          <button
            onClick={() => setActiveTab('tasks')}
            className={`px-3 py-1 text-sm rounded ${activeTab === 'tasks'
              ? 'bg-blue-500 text-[var(--primaryText)]'
              : 'bg-gray-100 text-[var(--primaryText)] hover:bg-gray-200'
              }`}
          >
            Tasks ({tasks.length})
          </button>
          <button
            onClick={() => setActiveTab('models')}
            className={`px-3 py-1 text-sm rounded ${activeTab === 'models'
              ? 'bg-blue-500 text-[var(--primaryText)]'
              : 'bg-gray-100 text-[var(--primaryText)] hover:bg-gray-200'
              }`}
          >
            Models ({models.length})
          </button>
          <button
            onClick={() => setActiveTab('metadata')}
            className={`px-3 py-1 text-sm rounded ${activeTab === 'metadata'
              ? 'bg-blue-500 text-[var(--primaryText)]'
              : 'bg-gray-100 text-[var(--primaryText)] hover:bg-gray-200'
              }`}
          >
            Config
          </button>
          {activeTab === 'tasks' && onAddTask && (
            <button
              onClick={() => setShowAddModal(true)}
              className="ml-auto px-3 py-1 text-sm rounded bg-green-600 text-[var(--primaryText)] hover:bg-green-700"
            >
              Add Task
            </button>
          )}
        </div>
      </div>

      <div className="flex-1 p-4 overflow-y-auto">
        {activeTab === 'tasks' && renderTasksTable()}
        {activeTab === 'models' && renderModelsTable()}
        {activeTab === 'metadata' && renderMetadataTable()}
      </div>

      {/* Generation button removed; generation is triggered from workspace toolbar */}

      {/* Add Task Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-[var(--primaryBackground)] rounded-lg shadow-xl w-full max-w-4xl max-h-[90vh] overflow-hidden">
            <div className="flex justify-between items-center p-4 border-b">
              <h3 className="text-lg font-semibold">Add Custom Task</h3>
              <button onClick={() => setShowAddModal(false)} className="text-2xl text-gray-500 hover:text-[var(--primaryText)]">×</button>
            </div>
            <div className="p-6 space-y-4 overflow-y-auto max-h-[70vh]">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[var(--primaryText)] mb-1">Task ID *</label>
                  <input
                    className="w-full border border-gray-300 rounded-md p-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    value={newTask.taskInterfaceID}
                    onChange={e => setNewTask({ ...newTask, taskInterfaceID: e.target.value })}
                    placeholder="Enter unique task identifier"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[var(--primaryText)] mb-1">Category</label>
                  <input
                    className="w-full border border-gray-300 rounded-md p-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    value={newTask.category}
                    onChange={e => setNewTask({ ...newTask, category: e.target.value })}
                    placeholder="e.g., Authentication, Data Management"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[var(--primaryText)] mb-1">Business Impact</label>
                  <select
                    className="w-full border border-gray-300 rounded-md p-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    value={newTask.businessImpact}
                    onChange={e => setNewTask({ ...newTask, businessImpact: e.target.value })}
                  >
                    <option value="">Select impact level</option>
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                    <option value="Critical">Critical</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-[var(--primaryText)] mb-1">Implementation Complexity</label>
                  <select
                    className="w-full border border-gray-300 rounded-md p-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    value={newTask.implementationComplexity}
                    onChange={e => setNewTask({ ...newTask, implementationComplexity: e.target.value })}
                  >
                    <option value="">Select complexity</option>
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                    <option value="Very High">Very High</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-[var(--primaryText)] mb-1">Business Function</label>
                <input
                  className="w-full border border-gray-300 rounded-md p-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  value={newTask.businessFunction}
                  onChange={e => setNewTask({ ...newTask, businessFunction: e.target.value })}
                  placeholder="Describe the business function this task serves"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-[var(--primaryText)] mb-1">Technical Specification</label>
                <textarea
                  className="w-full border border-gray-300 rounded-md p-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  rows={3}
                  value={newTask.technicalSpecification}
                  onChange={e => setNewTask({ ...newTask, technicalSpecification: e.target.value })}
                  placeholder="Detailed technical requirements and specifications"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[var(--primaryText)] mb-1">Domain Expertise Required</label>
                  <input
                    className="w-full border border-gray-300 rounded-md p-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    value={newTask.domainExpertiseRequired}
                    onChange={e => setNewTask({ ...newTask, domainExpertiseRequired: e.target.value })}
                    placeholder="e.g., Security, Database Design, UI/UX"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[var(--primaryText)] mb-1">Models Involved</label>
                  <input
                    className="w-full border border-gray-300 rounded-md p-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    value={newTask.modelsInvolved.join(', ')}
                    onChange={e => setNewTask({ ...newTask, modelsInvolved: e.target.value.split(',').map(s => s.trim()).filter(Boolean) })}
                    placeholder="User, Product, Order (comma separated)"
                  />
                  <p className="text-xs text-gray-500 mt-1">Separate multiple models with commas</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-[var(--primaryText)] mb-1">External Integrations</label>
                  <input
                    className="w-full border border-gray-300 rounded-md p-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    value={newTask.externalIntegrations.join(', ')}
                    onChange={e => setNewTask({ ...newTask, externalIntegrations: e.target.value.split(',').map(s => s.trim()).filter(Boolean) })}
                    placeholder="PayPal, SendGrid, AWS S3 (comma separated)"
                  />
                  <p className="text-xs text-gray-500 mt-1">Separate multiple integrations with commas</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[var(--primaryText)] mb-1">Performance Requirements</label>
                  <input
                    className="w-full border border-gray-300 rounded-md p-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    value={newTask.performanceRequirements.join(', ')}
                    onChange={e => setNewTask({ ...newTask, performanceRequirements: e.target.value.split(',').map(s => s.trim()).filter(Boolean) })}
                    placeholder="< 200ms response, 99.9% uptime (comma separated)"
                  />
                  <p className="text-xs text-gray-500 mt-1">Separate multiple requirements with commas</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-[var(--primaryText)] mb-1">Compliance Considerations</label>
                  <input
                    className="w-full border border-gray-300 rounded-md p-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    value={newTask.complianceConsiderations.join(', ')}
                    onChange={e => setNewTask({ ...newTask, complianceConsiderations: e.target.value.split(',').map(s => s.trim()).filter(Boolean) })}
                    placeholder="GDPR, HIPAA, SOX (comma separated)"
                  />
                  <p className="text-xs text-gray-500 mt-1">Separate multiple considerations with commas</p>
                </div>
              </div>
            </div>
            <div className="p-4 border-t bg-gray-50 flex justify-end gap-3">
              <button
                className="px-4 py-2 rounded-md bg-gray-200 text-[var(--primaryText)] hover:bg-gray-300 transition-colors"
                onClick={() => setShowAddModal(false)}
              >
                Cancel
              </button>
              <button
                className="px-4 py-2 rounded-md bg-blue-600 text-[var(--primaryText)] hover:bg-blue-700 transition-colors disabled:opacity-50"
                onClick={handleAddTask}
                disabled={!newTask.taskInterfaceID.trim()}
              >
                Save Task
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
export default TasksPanel