import { useEffect, useState } from 'react';
import { supabase, RiskAssessment } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { Plus, AlertTriangle, FileDown } from 'lucide-react';
import { exportRiskAssessmentToPDF } from '../../utils/pdfExport';

export default function RiskAssessmentsView() {
  const [risks, setRisks] = useState<RiskAssessment[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const { profile } = useAuth();

  useEffect(() => {
    loadRisks();
  }, []);

  const loadRisks = async () => {
    try {
      const { data, error } = await supabase
        .from('risk_assessments')
        .select('*')
        .order('risk_level', { ascending: false });

      if (error) throw error;
      setRisks(data);
    } catch (error) {
      console.error('Error loading risk assessments:', error);
    } finally {
      setLoading(false);
    }
  };

  const getRiskColor = (level: number) => {
    if (level >= 20) return 'bg-red-500';
    if (level >= 15) return 'bg-orange-500';
    if (level >= 10) return 'bg-yellow-500';
    if (level >= 5) return 'bg-blue-500';
    return 'bg-green-500';
  };

  const getRiskLabel = (level: number) => {
    if (level >= 20) return 'Extreme';
    if (level >= 15) return 'High';
    if (level >= 10) return 'Moderate';
    if (level >= 5) return 'Low';
    return 'Very Low';
  };

  const canManageRisks = profile?.role === 'admin' || profile?.role === 'manager';

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Risk Assessments</h1>
          <p className="text-gray-600 mt-1">Identify and manage workplace hazards</p>
        </div>
        {canManageRisks && (
          <button
            onClick={() => setShowForm(true)}
            className="flex items-center space-x-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
          >
            <Plus className="w-5 h-5" />
            <span>New Assessment</span>
          </button>
        )}
      </div>

      {loading ? (
        <div className="text-center py-12">
          <div className="text-gray-500">Loading risk assessments...</div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {risks.length === 0 ? (
            <div className="col-span-2 bg-white rounded-xl shadow-sm border border-gray-100 p-12 text-center">
              <p className="text-gray-500">No risk assessments found</p>
            </div>
          ) : (
            risks.map((risk) => (
              <div key={risk.id} className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
                <div className="flex items-start justify-between mb-4">
                  <h3 className="text-lg font-semibold text-gray-900">{risk.title}</h3>
                  <div className="flex items-center space-x-2">
                    <div className={`w-16 h-16 rounded-lg ${getRiskColor(risk.risk_level)} flex items-center justify-center`}>
                      <span className="text-white font-bold text-xl">{risk.risk_level}</span>
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600">Risk Level:</span>
                    <span className={`px-3 py-1 rounded-full text-white font-medium ${getRiskColor(risk.risk_level)}`}>
                      {getRiskLabel(risk.risk_level)}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600">Area:</span>
                    <span className="font-medium text-gray-900">{risk.area}</span>
                  </div>

                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600">Hazard Type:</span>
                    <span className="font-medium text-gray-900">{risk.hazard_type}</span>
                  </div>

                  <div className="grid grid-cols-2 gap-4 pt-2">
                    <div className="text-center p-3 bg-gray-50 rounded-lg">
                      <div className="text-2xl font-bold text-gray-900">{risk.likelihood}</div>
                      <div className="text-xs text-gray-600">Likelihood</div>
                    </div>
                    <div className="text-center p-3 bg-gray-50 rounded-lg">
                      <div className="text-2xl font-bold text-gray-900">{risk.consequence}</div>
                      <div className="text-xs text-gray-600">Consequence</div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-gray-200">
                    <p className="text-sm text-gray-600 mb-1 font-medium">Control Measures:</p>
                    <p className="text-sm text-gray-700">{risk.control_measures}</p>
                  </div>

                  <div className="flex items-center justify-between text-sm pt-2">
                    <span className="text-gray-600">Review Date:</span>
                    <span className="font-medium text-gray-900">{new Date(risk.review_date).toLocaleDateString()}</span>
                  </div>

                  <div className="flex items-center justify-between pt-2">
                    <span className={`inline-block px-3 py-1 text-xs rounded-full ${
                      risk.status === 'active' ? 'bg-green-100 text-green-700' :
                      risk.status === 'draft' ? 'bg-gray-100 text-gray-700' :
                      'bg-blue-100 text-blue-700'
                    }`}>
                      {risk.status}
                    </span>
                    <button
                      onClick={() => exportRiskAssessmentToPDF(risk)}
                      className="flex items-center space-x-1 text-marina-600 hover:text-marina-700 text-sm"
                    >
                      <FileDown className="w-4 h-4" />
                      <span>Export PDF</span>
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {showForm && <RiskAssessmentForm onClose={() => setShowForm(false)} onSuccess={loadRisks} />}
    </div>
  );
}

function RiskAssessmentForm({ onClose, onSuccess }: { onClose: () => void; onSuccess: () => void }) {
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    area: '',
    hazard_type: '',
    likelihood: 3,
    consequence: 3,
    control_measures: '',
    review_date: '',
  });
  const [loading, setLoading] = useState(false);
  const { user } = useAuth();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const { error } = await supabase.from('risk_assessments').insert({
        ...formData,
        assessed_by: user!.id,
        status: 'active',
      });

      if (error) throw error;
      onSuccess();
      onClose();
    } catch (error) {
      console.error('Error creating risk assessment:', error);
      alert('Failed to create risk assessment');
    } finally {
      setLoading(false);
    }
  };

  const riskLevel = formData.likelihood * formData.consequence;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b border-gray-200">
          <h2 className="text-2xl font-bold text-gray-900">New Risk Assessment</h2>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Title</label>
            <input
              type="text"
              required
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Description</label>
            <textarea
              required
              rows={3}
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Area</label>
              <input
                type="text"
                required
                value={formData.area}
                onChange={(e) => setFormData({ ...formData, area: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Hazard Type</label>
              <input
                type="text"
                required
                value={formData.hazard_type}
                onChange={(e) => setFormData({ ...formData, hazard_type: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>

          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="flex items-center space-x-2 mb-3">
              <AlertTriangle className="w-5 h-5 text-blue-600" />
              <h3 className="font-medium text-gray-900">Risk Matrix</h3>
            </div>

            <div className="grid grid-cols-2 gap-4 mb-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Likelihood (1-5)
                </label>
                <input
                  type="range"
                  min="1"
                  max="5"
                  value={formData.likelihood}
                  onChange={(e) => setFormData({ ...formData, likelihood: parseInt(e.target.value) })}
                  className="w-full"
                />
                <div className="text-center text-2xl font-bold text-gray-900 mt-2">
                  {formData.likelihood}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Consequence (1-5)
                </label>
                <input
                  type="range"
                  min="1"
                  max="5"
                  value={formData.consequence}
                  onChange={(e) => setFormData({ ...formData, consequence: parseInt(e.target.value) })}
                  className="w-full"
                />
                <div className="text-center text-2xl font-bold text-gray-900 mt-2">
                  {formData.consequence}
                </div>
              </div>
            </div>

            <div className="text-center p-3 bg-white rounded-lg border-2 border-blue-300">
              <div className="text-sm text-gray-600 mb-1">Calculated Risk Level</div>
              <div className="text-4xl font-bold text-blue-600">{riskLevel}</div>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Control Measures</label>
            <textarea
              required
              rows={3}
              value={formData.control_measures}
              onChange={(e) => setFormData({ ...formData, control_measures: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="Describe measures to control or mitigate this risk..."
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Review Date</label>
            <input
              type="date"
              required
              value={formData.review_date}
              onChange={(e) => setFormData({ ...formData, review_date: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          <div className="flex space-x-4 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
            >
              {loading ? 'Creating...' : 'Create Assessment'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
