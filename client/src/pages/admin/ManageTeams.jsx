import { useEffect, useState } from 'react';
import { teamAPI, tournamentAPI } from '../../services/api';
import { Plus, Edit, Trash2, X } from 'lucide-react';
import toast from 'react-hot-toast';

const ManageTeams = () => {
  const [teams, setTeams] = useState([]);
  const [tournaments, setTournaments] = useState([]);
  const [selectedTournament, setSelectedTournament] = useState('');
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState({ name: '', shortName: '', tournament: '', primaryColor: '#1e40af' });
  const [logoFile, setLogoFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState(null);

  useEffect(() => { tournamentAPI.getAll().then(res => setTournaments(res.data.data)); }, []);
  useEffect(() => { if (selectedTournament) fetchTeams(); }, [selectedTournament]);

  const fetchTeams = async () => {
    setLoading(true);
    try { const res = await teamAPI.getByTournament(selectedTournament); setTeams(res.data.data); }
    catch (error) { toast.error('Failed to fetch teams'); }
    finally { setLoading(false); }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      let res;
      if (editingId) {
        res = await teamAPI.update(editingId, { ...formData, tournament: selectedTournament });
        toast.success('Team updated');
      } else {
        res = await teamAPI.create({ ...formData, tournament: selectedTournament });
        toast.success('Team created');
      }
      
      // Upload logo if provided
      try {
        const targetId = editingId || res.data.data._id;
        if (logoFile && targetId) {
          const fd = new FormData();
          fd.append('logo', logoFile);
          await teamAPI.uploadLogo(targetId, fd);
          toast.success('Logo uploaded!');
        }
      } catch (e) {
        console.warn('Logo upload failed', e);
      }
      
      setShowForm(false);
      setEditingId(null);
      setFormData({ name: '', shortName: '', tournament: '', primaryColor: '#1e40af' });
      setLogoFile(null);
      setLogoPreview(null);
      fetchTeams();
    } catch (error) { toast.error(error.response?.data?.error || 'Failed to save team'); }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this team?')) return;
    try { await teamAPI.delete(id); toast.success('Team deleted'); fetchTeams(); }
    catch (error) { toast.error(error.response?.data?.error || 'Failed to delete'); }
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Manage Teams</h1>
        {selectedTournament && <button onClick={() => setShowForm(true)} className="btn btn-primary"><Plus className="w-4 h-4 mr-2" />Add Team</button>}
      </div>

      <div className="card p-4 mb-6">
        <label className="label">Select Tournament</label>
        <select className="input max-w-md" value={selectedTournament} onChange={(e) => setSelectedTournament(e.target.value)}>
          <option value="">-- Select Tournament --</option>
          {tournaments.map(t => <option key={t._id} value={t._id}>{t.name} ({t.season})</option>)}
        </select>
      </div>

      {showForm && (
        <div className="card p-6 mb-6">
          <div className="mb-6">
            <h2 className="text-xl font-bold mb-1">{editingId ? '✏️ Edit Team' : '➕ Add Team'}</h2>
            <p className="text-sm text-gray-600">{editingId ? 'Update team details and logo' : 'Create a new team with logo and colors'}</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Basic Info */}
            <div className="border-b pb-6">
              <h3 className="font-semibold text-lg mb-4">Team Information</h3>
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="label">Team Name *</label>
                  <input className="input" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} placeholder="e.g., Mumbai Indians" required />
                </div>
                <div>
                  <label className="label">Short Name (3-5 chars) *</label>
                  <input className="input" maxLength={5} value={formData.shortName} onChange={(e) => setFormData({ ...formData, shortName: e.target.value.toUpperCase() })} placeholder="e.g., MI" required />
                </div>
              </div>
            </div>

            {/* Logo Section */}
            <div className="border-b pb-6">
              <h3 className="font-semibold text-lg mb-4">Team Logo</h3>
              <div>
                <label className="label">Upload Logo Image</label>
                <input type="file" accept="image/*" className="input" onChange={(e) => {
                  const f = e.target.files?.[0];
                  setLogoFile(f || null);
                  if (f) {
                    const reader = new FileReader();
                    reader.onload = () => setLogoPreview(reader.result);
                    reader.readAsDataURL(f);
                  } else setLogoPreview(null);
                }} />
                <p className="text-xs text-gray-500 mt-2">Recommended: Square image (200x200px or larger), supports JPG/PNG</p>
                {logoPreview && (
                  <div className="mt-4">
                    <p className="text-sm text-gray-600 mb-2">Preview:</p>
                    <div className="flex items-center gap-4">
                      <img src={logoPreview} alt="logo" className="w-24 h-24 object-cover rounded border-2 border-gray-200" />
                      <button type="button" onClick={() => { setLogoFile(null); setLogoPreview(null); }} className="p-2 text-red-600 hover:bg-red-100 rounded">
                        <X className="w-5 h-5" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Colors */}
            <div className="border-b pb-6">
              <h3 className="font-semibold text-lg mb-4">Colors</h3>
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="label">Primary Color</label>
                  <div className="flex gap-2 items-center">
                    <input type="color" className="input h-10 w-20" value={formData.primaryColor} onChange={(e) => setFormData({ ...formData, primaryColor: e.target.value })} />
                    <div className="w-12 h-12 rounded border-2 border-gray-300" style={{ backgroundColor: formData.primaryColor }}></div>
                    <span className="text-sm text-gray-600">{formData.primaryColor}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-2 justify-end pt-4">
              <button type="button" onClick={() => { setShowForm(false); setEditingId(null); setLogoFile(null); setLogoPreview(null); }} className="btn btn-secondary">
                Cancel
              </button>
              <button type="submit" className="btn btn-primary">
                {editingId ? '💾 Update Team' : '✨ Create Team'}
              </button>
            </div>
          </form>
        </div>
      )}

      {selectedTournament && (
        <div className="card overflow-hidden">
          {loading ? <div className="p-8 text-center">Loading...</div> : teams.length > 0 ? (
            <table className="table">
              <thead><tr><th>Team</th><th>Short</th><th>Logo</th><th>Players</th><th>Budget</th><th>Actions</th></tr></thead>
              <tbody>
                {teams.map((team) => (
                  <tr key={team._id}>
                    <td className="flex items-center"><div className="w-8 h-8 rounded mr-3" style={{ backgroundColor: team.primaryColor }}></div>{team.name}</td>
                    <td>{team.shortName}</td>
                    <td>{team.logo ? <img src={team.logo} alt={team.name} className="w-8 h-8 object-cover rounded" /> : <span className="text-xs text-gray-400">No logo</span>}</td>
                    <td>{team.squad?.length || 0}</td>
                    <td>₹{((team.budget?.remaining || 0) / 10000000).toFixed(2)} Cr</td>
                    <td>
                      <div className="flex gap-1">
                        <button onClick={() => {
                          setEditingId(team._id);
                          setFormData({
                            name: team.name,
                            shortName: team.shortName,
                            tournament: selectedTournament,
                            primaryColor: team.primaryColor || '#1e40af'
                          });
                          setLogoPreview(team.logo || null);
                          setShowForm(true);
                        }} className="p-2 hover:bg-blue-100 rounded text-blue-600" title="Edit team">
                          <Edit className="w-4 h-4" />
                        </button>
                        <button onClick={() => handleDelete(team._id)} className="p-2 hover:bg-red-100 rounded text-red-600" title="Delete team">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : <div className="p-8 text-center text-gray-500">No teams yet</div>}
        </div>
      )}
    </div>
  );
};

export default ManageTeams;
