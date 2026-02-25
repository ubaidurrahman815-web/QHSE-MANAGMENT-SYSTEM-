import { useEffect, useState } from 'react';
import { supabase, Incident, Profile } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { Plus, Search, Download } from 'lucide-react';
import { exportIncidentToPDF } from '../../utils/pdfExport';

type IncidentWithReporter = Incident & {
  reporter: Profile;
};

export default function IncidentsView() {
  const [incidents, setIncidents] = useState<IncidentWithReporter[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [filterStatus, setFilterStatus] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editData, setEditData] = useState<Partial<Incident>>({});

  const { profile } = useAuth();

  useEffect(() => {
    loadIncidents();
  }, []);

  const loadIncidents = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('incidents')
      .select(`*, reporter:profiles!incidents_reported_by_fkey(*)`)
      .order('created_at', { ascending: false });

    if (!error) setIncidents(data as IncidentWithReporter[]);
    setLoading(false);
  };

  const updateIncident = async (id: string) => {
    const { error } = await supabase
      .from('incidents')
      .update(editData)
      .eq('id', id);

    if (error) {
      alert('Update failed');
      return;
    }

    setEditingId(null);
    setEditData({});
    loadIncidents();
  };

  const deleteIncident = async (id: string) => {
    if (!confirm('Are you sure you want to delete this incident?')) return;

    const { error } = await supabase
      .from('incidents')
      .delete()
      .eq('id', id);

    if (error) {
      alert('Delete failed');
      return;
    }

    loadIncidents();
  };

  const filteredIncidents = incidents.filter(i => {
    const statusOk = filterStatus === 'all' || i.status === filterStatus;
    const searchOk =
      i.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      i.description.toLowerCase().includes(searchTerm.toLowerCase());
    return statusOk && searchOk;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Incident Management</h1>
          <p className="text-gray-600">Report and track safety incidents</p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="bg-marina-600 text-white px-4 py-2 rounded-lg flex items-center gap-2"
        >
          <Plus size={18} /> Report Incident
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-xl border">
        <div className="flex gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-3 text-gray-400" size={18} />
            <input
              className="w-full pl-10 pr-4 py-2 border rounded-lg"
              placeholder="Search..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
            />
          </div>
          <select
            className="border rounded-lg px-4 py-2"
            value={filterStatus}
            onChange={e => setFilterStatus(e.target.value)}
          >
            <option value="all">All</option>
            <option value="open">Open</option>
            <option value="investigating">Investigating</option>
            <option value="resolved">Resolved</option>
            <option value="closed">Closed</option>
          </select>
        </div>
      </div>

      {/* List */}
      {loading ? (
        <p className="text-center text-gray-500">Loading...</p>
      ) : filteredIncidents.length === 0 ? (
        <p className="text-center text-gray-500">No incidents found</p>
      ) : (
        filteredIncidents.map(incident => (
          <div
            key={incident.id}
            className="bg-white p-6 rounded-xl border space-y-3"
          >
            {/* Title */}
            {editingId === incident.id ? (
              <input
                className="border rounded px-2 py-1 w-full"
                value={editData.title ?? incident.title}
                onChange={e =>
                  setEditData({ ...editData, title: e.target.value })
                }
              />
            ) : (
              <h3 className="text-lg font-semibold">{incident.title}</h3>
            )}

            {/* Description */}
            {editingId === incident.id ? (
              <textarea
                className="border rounded px-2 py-1 w-full"
                value={editData.description ?? incident.description}
                onChange={e =>
                  setEditData({ ...editData, description: e.target.value })
                }
              />
            ) : (
              <p className="text-gray-600">{incident.description}</p>
            )}

            {/* Info */}
            <div className="text-sm text-gray-500 flex flex-wrap gap-4">
              <span>Type: {incident.incident_type.replace(/_/g, ' ')}</span>
              <span>Location: {incident.location}</span>
              <span>Reported by: {incident.reporter?.full_name}</span>
              <span>
                Date: {new Date(incident.date_occurred).toLocaleDateString()}
              </span>
            </div>

            {/* Actions */}
            <div className="flex justify-end gap-3 text-sm">
              {editingId === incident.id ? (
                <>
                  <button
                    onClick={() => updateIncident(incident.id)}
                    className="text-green-600"
                  >
                    💾 Save
                  </button>
                  <button
                    onClick={() => setEditingId(null)}
                    className="text-gray-500"
                  >
                    Cancel
                  </button>
                </>
              ) : (
                <>
                  <button
                    onClick={() => {
                      setEditingId(incident.id);
                      setEditData(incident);
                    }}
                    className="text-blue-600"
                  >
                    ✏️ Edit
                  </button>
                  <button
                    onClick={() => deleteIncident(incident.id)}
                    className="text-red-600"
                  >
                    🗑️ Delete
                  </button>
                  <button
                    onClick={() =>
                      exportIncidentToPDF(incident, incident.reporter)
                    }
                    className="text-marina-600 flex items-center gap-1"
                  >
                    <Download size={14} /> PDF
                  </button>
                </>
              )}
            </div>
          </div>
        ))
      )}

      {showForm && (
        <IncidentForm
          onClose={() => setShowForm(false)}
          onSuccess={loadIncidents}
        />
      )}
    </div>
  );
}

/* -------------------- INCIDENT FORM -------------------- */

function IncidentForm({
  onClose,
  onSuccess,
}: {
  onClose: () => void;
  onSuccess: () => void;
}) {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    incident_type: 'near_miss',
    severity: 'medium',
    location: '',
    date_occurred: new Date().toISOString().split('T')[0],
  });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    const { error } = await supabase.from('incidents').insert({
      ...formData,
      reported_by: user!.id,
      status: 'open',
    });

    if (!error) {
      onSuccess();
      onClose();
    } else {
      alert('Failed to submit incident');
    }

    setLoading(false);
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex justify-center items-center z-50">
      <form
        onSubmit={submit}
        className="bg-white p-6 rounded-xl w-full max-w-xl space-y-4"
      >
        <h2 className="text-xl font-bold">Report Incident</h2>

        <input
          required
          placeholder="Title"
          className="w-full border px-3 py-2 rounded"
          value={formData.title}
          onChange={e => setFormData({ ...formData, title: e.target.value })}
        />

        <textarea
          required
          placeholder="Description"
          className="w-full border px-3 py-2 rounded"
          value={formData.description}
          onChange={e =>
            setFormData({ ...formData, description: e.target.value })
          }
        />

        <input
          required
          placeholder="Location"
          className="w-full border px-3 py-2 rounded"
          value={formData.location}
          onChange={e => setFormData({ ...formData, location: e.target.value })}
        />

        <input
          type="date"
          className="w-full border px-3 py-2 rounded"
          value={formData.date_occurred}
          onChange={e =>
            setFormData({ ...formData, date_occurred: e.target.value })
          }
        />

        <div className="flex gap-3">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 border rounded py-2"
          >
            Cancel
          </button>
          <button
            disabled={loading}
            className="flex-1 bg-marina-600 text-white rounded py-2"
          >
            {loading ? 'Submitting...' : 'Submit'}
          </button>
        </div>
      </form>
    </div>
  );
}
