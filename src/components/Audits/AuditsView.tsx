import { useEffect, useState } from 'react';
import { supabase, Audit } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { Plus, Calendar } from 'lucide-react';

export default function AuditsView() {
  const [audits, setAudits] = useState<Audit[]>([]);
  const [loading, setLoading] = useState(true);
  const { profile } = useAuth();

  useEffect(() => {
    loadAudits();
  }, []);

  const loadAudits = async () => {
    try {
      const { data, error } = await supabase
        .from('audits')
        .select('*')
        .order('scheduled_date', { ascending: true });

      if (error) throw error;
      setAudits(data);
    } catch (error) {
      console.error('Error loading audits:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Audits & Inspections</h1>
          <p className="text-gray-600 mt-1">Schedule and track compliance audits</p>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-12">
          <div className="text-gray-500">Loading audits...</div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {audits.length === 0 ? (
            <div className="col-span-2 bg-white rounded-xl shadow-sm border border-gray-100 p-12 text-center">
              <p className="text-gray-500">No audits scheduled</p>
            </div>
          ) : (
            audits.map((audit) => (
              <div key={audit.id} className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
                <div className="flex items-start justify-between mb-4">
                  <h3 className="text-lg font-semibold text-gray-900">{audit.title}</h3>
                  <span className={`px-3 py-1 text-xs rounded-full font-medium ${
                    audit.status === 'completed' ? 'bg-green-100 text-green-700' :
                    audit.status === 'in_progress' ? 'bg-blue-100 text-blue-700' :
                    audit.status === 'overdue' ? 'bg-red-100 text-red-700' :
                    'bg-yellow-100 text-yellow-700'
                  }`}>
                    {audit.status}
                  </span>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center space-x-2 text-sm text-gray-600">
                    <Calendar className="w-4 h-4" />
                    <span>Scheduled: {new Date(audit.scheduled_date).toLocaleDateString()}</span>
                  </div>

                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600">Type:</span>
                    <span className="font-medium text-gray-900 capitalize">{audit.audit_type}</span>
                  </div>

                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600">Area:</span>
                    <span className="font-medium text-gray-900">{audit.area}</span>
                  </div>

                  {audit.score !== null && (
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-600">Score:</span>
                      <span className={`font-bold ${
                        audit.score >= 90 ? 'text-green-600' :
                        audit.score >= 70 ? 'text-yellow-600' :
                        'text-red-600'
                      }`}>
                        {audit.score}%
                      </span>
                    </div>
                  )}

                  {audit.findings && (
                    <div className="pt-3 border-t border-gray-200">
                      <p className="text-sm text-gray-600 mb-1 font-medium">Findings:</p>
                      <p className="text-sm text-gray-700">{audit.findings}</p>
                    </div>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
