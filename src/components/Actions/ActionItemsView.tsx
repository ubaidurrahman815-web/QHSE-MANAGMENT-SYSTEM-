import { useEffect, useState } from 'react';
import { supabase, ActionItem, Profile } from '../../lib/supabase';
import { CheckSquare, Clock, AlertCircle } from 'lucide-react';

type ActionWithAssignee = ActionItem & {
  assignee: Profile;
};

export default function ActionItemsView() {
  const [actions, setActions] = useState<ActionWithAssignee[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<string>('all');

  useEffect(() => {
    loadActions();
  }, []);

  const loadActions = async () => {
    try {
      const { data, error } = await supabase
        .from('action_items')
        .select(`
          *,
          assignee:profiles!action_items_assigned_to_fkey(*)
        `)
        .order('due_date', { ascending: true });

      if (error) throw error;
      setActions(data as ActionWithAssignee[]);
    } catch (error) {
      console.error('Error loading action items:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredActions = actions.filter(action =>
    filterStatus === 'all' || action.status === filterStatus
  );

  const isOverdue = (dueDate: string, status: string) => {
    return status !== 'completed' && new Date(dueDate) < new Date();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Action Items</h1>
          <p className="text-gray-600 mt-1">Track corrective and preventive actions</p>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        >
          <option value="all">All Status</option>
          <option value="open">Open</option>
          <option value="in_progress">In Progress</option>
          <option value="completed">Completed</option>
          <option value="overdue">Overdue</option>
        </select>
      </div>

      {loading ? (
        <div className="text-center py-12">
          <div className="text-gray-500">Loading action items...</div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {filteredActions.length === 0 ? (
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-12 text-center">
              <p className="text-gray-500">No action items found</p>
            </div>
          ) : (
            filteredActions.map((action) => {
              const overdue = isOverdue(action.due_date, action.status);
              return (
                <div key={action.id} className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 hover:shadow-md transition-shadow">
                  <div className="flex items-start justify-between">
                    <div className="flex items-start space-x-4 flex-1">
                      <div className={`w-12 h-12 rounded-lg flex items-center justify-center flex-shrink-0 ${
                        action.status === 'completed' ? 'bg-green-100' :
                        overdue ? 'bg-red-100' :
                        'bg-blue-100'
                      }`}>
                        {action.status === 'completed' ? (
                          <CheckSquare className={`w-6 h-6 ${
                            action.status === 'completed' ? 'text-green-600' :
                            overdue ? 'text-red-600' :
                            'text-blue-600'
                          }`} />
                        ) : overdue ? (
                          <AlertCircle className="w-6 h-6 text-red-600" />
                        ) : (
                          <Clock className="w-6 h-6 text-blue-600" />
                        )}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center space-x-2">
                          <h3 className="text-lg font-semibold text-gray-900">{action.title}</h3>
                          <span className={`px-2 py-1 text-xs rounded-full font-medium ${
                            action.priority === 'critical' ? 'bg-red-100 text-red-700' :
                            action.priority === 'high' ? 'bg-orange-100 text-orange-700' :
                            action.priority === 'medium' ? 'bg-yellow-100 text-yellow-700' :
                            'bg-blue-100 text-blue-700'
                          }`}>
                            {action.priority}
                          </span>
                        </div>
                        <p className="text-gray-600 mt-2">{action.description}</p>
                        <div className="flex flex-wrap items-center gap-4 mt-3 text-sm">
                          <span className="text-gray-500">
                            <span className="font-medium">Assigned to:</span> {action.assignee?.full_name}
                          </span>
                          <span className={`${overdue ? 'text-red-600 font-medium' : 'text-gray-500'}`}>
                            <span className="font-medium">Due:</span> {new Date(action.due_date).toLocaleDateString()}
                            {overdue && ' (Overdue)'}
                          </span>
                          {action.related_to_type && (
                            <span className="text-gray-500">
                              <span className="font-medium">Related to:</span> {action.related_to_type}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    <span className={`px-3 py-1 text-sm rounded-full font-medium whitespace-nowrap ${
                      action.status === 'completed' ? 'bg-green-100 text-green-700' :
                      action.status === 'in_progress' ? 'bg-blue-100 text-blue-700' :
                      overdue ? 'bg-red-100 text-red-700' :
                      'bg-yellow-100 text-yellow-700'
                    }`}>
                      {overdue && action.status !== 'completed' ? 'Overdue' : action.status.replace('_', ' ')}
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
