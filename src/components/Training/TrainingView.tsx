import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase";
import { GraduationCap, Trash2, Pencil, Download } from "lucide-react";
import jsPDF from "jspdf";

interface TrainingRecord {
  id?: string;
  document_ref_no: string;
  department: string;
  project_name: string;
  meeting_datetime: string;
  presented_by: string;
  location: string;
  position: string;
  topic_discussed: string;
  signature?: string;
  evidence_photo?: string;
}

export default function TrainingModule() {
  const [records, setRecords] = useState<TrainingRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [photoFile, setPhotoFile] = useState<File | null>(null);

  const [form, setForm] = useState<TrainingRecord>({
    document_ref_no: "",
    department: "",
    project_name: "",
    meeting_datetime: "",
    presented_by: "",
    location: "",
    position: "",
    topic_discussed: "",
  });

  useEffect(() => {
    fetchRecords();
  }, []);

  const fetchRecords = async () => {
    const { data } = await supabase
      .from("training_records")
      .select("*")
      .order("meeting_datetime", { ascending: false });

    setRecords(data || []);
    setLoading(false);
  };

  const resetForm = () => {
    setForm({
      document_ref_no: "",
      department: "",
      project_name: "",
      meeting_datetime: "",
      presented_by: "",
      location: "",
      position: "",
      topic_discussed: "",
    });
    setEditingId(null);
    setPhotoFile(null);
  };

  const handleSubmit = async (e: any) => {
    e.preventDefault();

    let photoPath = form.evidence_photo || "";

    if (photoFile) {
      const fileName = `${Date.now()}-${photoFile.name}`;
      await supabase.storage
        .from("training-evidence")
        .upload(fileName, photoFile);

      photoPath = fileName;
    }

    if (editingId) {
      await supabase
        .from("training_records")
        .update({ ...form, evidence_photo: photoPath })
        .eq("id", editingId);
    } else {
      await supabase
        .from("training_records")
        .insert([{ ...form, evidence_photo: photoPath }]);
    }

    resetForm();
    fetchRecords();
  };

  const handleEdit = (record: TrainingRecord) => {
    setForm(record);
    setEditingId(record.id || null);
  };

  const handleDelete = async (id: string) => {
    await supabase.from("training_records").delete().eq("id", id);
    fetchRecords();
  };

  const exportPDF = (record: TrainingRecord) => {
    const doc = new jsPDF();

    doc.addImage("/logo.png", "PNG", 10, 10, 30, 15);

    doc.setFontSize(14);
    doc.text("Your Company Name LLC", 50, 18);

    doc.setFontSize(12);
    doc.text(`Document Ref No: ${record.document_ref_no}`, 10, 40);
    doc.text(`Department: ${record.department}`, 10, 50);
    doc.text(`Project: ${record.project_name}`, 10, 60);
    doc.text(`Meeting Date: ${record.meeting_datetime}`, 10, 70);
    doc.text(`Presented By: ${record.presented_by}`, 10, 80);
    doc.text(`Location: ${record.location}`, 10, 90);
    doc.text(`Position: ${record.position}`, 10, 100);
    doc.text(`Topic Discussed: ${record.topic_discussed}`, 10, 110);

    doc.save(`Training-${record.document_ref_no}.pdf`);
  };

  return (
    <div className="space-y-8 p-6">
      <h1 className="text-3xl font-bold">Training Module</h1>

      {/* FORM */}
      <form
        onSubmit={handleSubmit}
        className="bg-white p-6 rounded-xl shadow space-y-4"
      >
        <div className="grid grid-cols-2 gap-4">
          <input
            required
            placeholder="Document Reference No"
            value={form.document_ref_no}
            onChange={(e) =>
              setForm({ ...form, document_ref_no: e.target.value })
            }
            className="border p-2 rounded"
          />

          <input
            required
            placeholder="Department"
            value={form.department}
            onChange={(e) =>
              setForm({ ...form, department: e.target.value })
            }
            className="border p-2 rounded"
          />

          <input
            required
            placeholder="Project Name / ID"
            value={form.project_name}
            onChange={(e) =>
              setForm({ ...form, project_name: e.target.value })
            }
            className="border p-2 rounded"
          />

          <input
            type="datetime-local"
            required
            value={form.meeting_datetime}
            onChange={(e) =>
              setForm({ ...form, meeting_datetime: e.target.value })
            }
            className="border p-2 rounded"
          />

          <input
            placeholder="Presented By"
            value={form.presented_by}
            onChange={(e) =>
              setForm({ ...form, presented_by: e.target.value })
            }
            className="border p-2 rounded"
          />

          <input
            placeholder="Location"
            value={form.location}
            onChange={(e) =>
              setForm({ ...form, location: e.target.value })
            }
            className="border p-2 rounded"
          />

          <input
            placeholder="Position"
            value={form.position}
            onChange={(e) =>
              setForm({ ...form, position: e.target.value })
            }
            className="border p-2 rounded"
          />
        </div>

        <textarea
          placeholder="Topic Discussed"
          value={form.topic_discussed}
          onChange={(e) =>
            setForm({ ...form, topic_discussed: e.target.value })
          }
          className="border p-2 rounded w-full"
        />

        <input
          type="file"
          onChange={(e) => setPhotoFile(e.target.files?.[0] || null)}
        />

        <div className="flex gap-3">
          <button
            type="submit"
            className="bg-blue-600 text-white px-4 py-2 rounded"
          >
            {editingId ? "Update" : "Save"}
          </button>

          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="bg-gray-500 text-white px-4 py-2 rounded"
            >
              Cancel
            </button>
          )}
        </div>
      </form>

      {/* LIST */}
      {loading ? (
        <p>Loading...</p>
      ) : (
        records.map((record) => (
          <div
            key={record.id}
            className="bg-white p-6 rounded-xl shadow border"
          >
            <div className="flex justify-between">
              <div className="flex gap-4">
                <div className="bg-blue-100 p-3 rounded-lg">
                  <GraduationCap className="text-blue-600" />
                </div>

                <div>
                  <h3 className="font-bold">{record.topic_discussed}</h3>
                  <p>Ref: {record.document_ref_no}</p>
                  <p>Project: {record.project_name}</p>
                  <p>Department: {record.department}</p>
                  <p>
                    Date:{" "}
                    {new Date(record.meeting_datetime).toLocaleString()}
                  </p>

                  {record.evidence_photo && (
                    <img
                      src={`https://YOUR_PROJECT_ID.supabase.co/storage/v1/object/public/training-evidence/${record.evidence_photo}`}
                      className="w-40 mt-2 rounded border"
                    />
                  )}
                </div>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={() => exportPDF(record)}
                  className="bg-blue-500 text-white p-2 rounded"
                >
                  <Download size={16} />
                </button>

                <button
                  onClick={() => handleEdit(record)}
                  className="bg-yellow-500 text-white p-2 rounded"
                >
                  <Pencil size={16} />
                </button>

                <button
                  onClick={() => handleDelete(record.id!)}
                  className="bg-red-600 text-white p-2 rounded"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          </div>
        ))
      )}
    </div>
  );
}
