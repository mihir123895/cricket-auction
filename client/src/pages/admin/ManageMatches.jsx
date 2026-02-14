import { useEffect, useState } from 'react';
import { matchAPI, tournamentAPI, teamAPI } from '../../services/api';
import { Plus, Play, Target } from 'lucide-react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';

const ManageMatches = () => {
  const [matches, setMatches] = useState([]);
  const [tournaments, setTournaments] = useState([]);
  const [teams, setTeams] = useState([]);
  const [selectedTournament, setSelectedTournament] = useState('');
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({ team1: '', team2: '', scheduledDate: '', overs: 20 });

  useEffect(() => { tournamentAPI.getAll().then(res => setTournaments(res.data.data)); }, []);
  useEffect(() => { if (selectedTournament) { fetchMatches(); fetchTeams(); } }, [selectedTournament]);

  const fetchMatches = async () => {
    setLoading(true);
    try { const res = await matchAPI.getByTournament(selectedTournament); setMatches(res.data.data); }
    catch (error) { toast.error('Failed to fetch matches'); }
    finally { setLoading(false); }
  };

  const fetchTeams = async () => {
    try { const res = await teamAPI.getByTournament(selectedTournament); setTeams(res.data.data); }
    catch (error) { console.error(error); }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await matchAPI.create({ ...formData, tournament: selectedTournament });
      toast.success('Match created');
      setShowForm(false); setFormData({ team1: '', team2: '', scheduledDate: '', overs: 20 });
      fetchMatches();
    } catch (error) { toast.error(error.response?.data?.error || 'Failed to create match'); }
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Manage Matches</h1>
        {selectedTournament && <button onClick={() => setShowForm(true)} className="btn btn-primary"><Plus className="w-4 h-4 mr-2" />Add Match</button>}
      </div>

      <div className="card p-4 mb-6">
        <label className="label">Select Tournament</label>
        <select className="input max-w-md" value={selectedTournament} onChange={(e) => setSelectedTournament(e.target.value)}>
          <option value="">-- Select Tournament --</option>
          {tournaments.map(t => <option key={t._id} value={t._id}>{t.name}</option>)}
        </select>
      </div>

      {showForm && (
        <div className="card p-6 mb-6">
          <form onSubmit={handleSubmit} className="grid md:grid-cols-4 gap-4">
            <div><label className="label">Team 1</label><select className="input" value={formData.team1} onChange={(e) => setFormData({ ...formData, team1: e.target.value })} required><option value="">Select</option>{teams.map(t => <option key={t._id} value={t._id}>{t.name}</option>)}</select></div>
            <div><label className="label">Team 2</label><select className="input" value={formData.team2} onChange={(e) => setFormData({ ...formData, team2: e.target.value })} required><option value="">Select</option>{teams.filter(t => t._id !== formData.team1).map(t => <option key={t._id} value={t._id}>{t.name}</option>)}</select></div>
            <div><label className="label">Date</label><input type="datetime-local" className="input" value={formData.scheduledDate} onChange={(e) => setFormData({ ...formData, scheduledDate: e.target.value })} required /></div>
            <div><label className="label">Overs</label><input type="number" className="input" value={formData.overs} onChange={(e) => setFormData({ ...formData, overs: parseInt(e.target.value) })} /></div>
            <div className="md:col-span-4 flex gap-2"><button type="submit" className="btn btn-primary">Create</button><button type="button" onClick={() => setShowForm(false)} className="btn btn-secondary">Cancel</button></div>
          </form>
        </div>
      )}

      {selectedTournament && (
        <div className="card overflow-hidden">
          {loading ? <div className="p-8 text-center">Loading...</div> : matches.length > 0 ? (
            <table className="table">
              <thead><tr><th>#</th><th>Match</th><th>Date</th><th>Status</th><th>Actions</th></tr></thead>
              <tbody>
                {matches.map((m) => (
                  <tr key={m._id}>
                    <td>{m.matchNumber}</td>
                    <td className="font-medium">{m.team1?.shortName} vs {m.team2?.shortName}</td>
                    <td>{new Date(m.scheduledDate).toLocaleDateString()}</td>
                    <td><span className={`badge ${m.status === 'live' ? 'badge-success' : m.status === 'completed' ? 'badge-primary' : 'badge-gray'}`}>{m.status}</span></td>
                    <td>
                      {(m.status === 'scheduled' || m.status === 'toss' || m.status === 'live' || m.status === 'innings_break') && (
                        <Link to={`/admin/scoring/${m._id}`} className="btn btn-success text-xs py-1 px-3"><Target className="w-3 h-3 mr-1" />Score</Link>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : <div className="p-8 text-center text-gray-500">No matches scheduled</div>}
        </div>
      )}
    </div>
  );
};

export default ManageMatches;
