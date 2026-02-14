import { useEffect, useState, useRef } from 'react';
import { playerAPI, tournamentAPI, reportAPI } from '../../services/api';
import { Plus, Upload, Trash2, Camera, User, X, Download, FileText, Edit, Search } from 'lucide-react';
import toast from 'react-hot-toast';

const ManagePlayers = () => {
  const [players, setPlayers] = useState([]);
  const [tournaments, setTournaments] = useState([]);
  const [selectedTournament, setSelectedTournament] = useState('');
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingPlayerId, setEditingPlayerId] = useState(null);
  const [formData, setFormData] = useState({ name: '', role: 'BAT', location: '', basePrice: 100000, dateOfBirth: '', photoUrl: '' });
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const fileInputRef = useRef(null);

  useEffect(() => { tournamentAPI.getAll().then(res => setTournaments(res.data.data)); }, []);
  useEffect(() => { if (selectedTournament) fetchPlayers(); }, [selectedTournament]);

  // Download players PDF
  const handleDownloadPDF = async () => {
    if (!selectedTournament) return;
    
    setDownloading(true);
    try {
      const response = await reportAPI.getPlayersReport(selectedTournament);
      const blob = new Blob([response.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      const tournament = tournaments.find(t => t._id === selectedTournament);
      link.download = `players-${tournament?.shortName || 'tournament'}-${Date.now()}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      toast.success('Players PDF downloaded!');
    } catch (error) {
      toast.error('Failed to download PDF');
      console.error(error);
    } finally {
      setDownloading(false);
    }
  };

  const fetchPlayers = async () => {
    setLoading(true);
    try {
      const params = { limit: 5000 };
      if (searchTerm && searchTerm.trim()) params.search = searchTerm.trim();
      const res = await playerAPI.getByTournament(selectedTournament, params);
      setPlayers(res.data.data);
    } catch (error) {
      toast.error('Failed to fetch players');
    } finally {
      setLoading(false);
    }
  };

  // Debounce searchTerm changes
  useEffect(() => {
    if (!selectedTournament) return;
    const t = setTimeout(() => {
      fetchPlayers();
    }, 400);
    return () => clearTimeout(t);
  }, [searchTerm, selectedTournament]);

  const handlePhotoChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        toast.error('Photo must be less than 5MB');
        return;
      }
      if (!file.type.startsWith('image/')) {
        toast.error('Please select an image file');
        return;
      }
      setPhotoFile(file);
      const reader = new FileReader();
      reader.onloadend = () => setPhotoPreview(reader.result);
      reader.readAsDataURL(file);
    }
  };

  const clearPhoto = () => {
    setPhotoFile(null);
    setPhotoPreview(null);
    setFormData(prev => ({ ...prev, photoUrl: '' }));
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handlePhotoUrlChange = (url) => {
    if (url.trim()) {
      // Try to validate URL
      try {
        new URL(url);
        setPhotoPreview(url);
        setFormData(prev => ({ ...prev, photoUrl: url }));
      } catch (error) {
        toast.error('Invalid URL format');
      }
    } else {
      setFormData(prev => ({ ...prev, photoUrl: '' }));
      if (!photoFile) setPhotoPreview(null);
    }
  };

  const resetForm = () => {
    setFormData({ name: '', role: 'BAT', location: '', basePrice: 100000, dateOfBirth: '', photoUrl: '' });
    clearPhoto();
    setEditingPlayerId(null);
    setShowForm(false);
  };

  const handleEditPlayer = (player) => {
    setEditingPlayerId(player._id);
    // Format date for input (DOB stored as ISO, input needs YYYY-MM-DD)
    const dobFormatted = player.dateOfBirth ? player.dateOfBirth.split('T')[0] : '';
    setFormData({
      name: player.name,
      role: player.role,
      location: player.location || '',
      basePrice: player.basePrice,
      dateOfBirth: dobFormatted,
      battingStyle: player.battingStyle || 'right_hand',
      bowlingStyle: player.bowlingStyle || 'none',
      phone: player.phone || '',
      email: player.email || '',
      age: player.age || '',
      photoUrl: ''
    });
    if (player.photo) {
      setPhotoPreview(player.photo);
    }
    setShowForm(true);
    // Scroll to top
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editingPlayerId) {
        // Update existing player
        const updateData = { ...formData };
        delete updateData.photoUrl; // Remove photoUrl from data (it's for file upload only)
        await playerAPI.update(editingPlayerId, updateData);
        
        // Upload photo if new one is selected (file takes priority over URL)
        if (photoFile) {
          const photoFormData = new FormData();
          photoFormData.append('photo', photoFile);
          try {
            await playerAPI.uploadPhoto(editingPlayerId, photoFormData);
          } catch (photoError) {
            console.error('Photo upload failed:', photoError);
            toast.error('Player updated but photo upload failed');
          }
        } else if (formData.photoUrl && formData.photoUrl.trim()) {
          // If URL provided but no file, update with URL directly
          try {
            await playerAPI.update(editingPlayerId, { photo: formData.photoUrl });
          } catch (urlError) {
            console.error('Photo URL update failed:', urlError);
          }
        }
        
        toast.success('Player updated successfully');
      } else {
        // Create new player
        const createData = { ...formData, tournament: selectedTournament };
        delete createData.photoUrl; // Remove photoUrl from data
        const res = await playerAPI.create(createData);
        const playerId = res.data.data._id;
        
        // Then upload photo if selected (file takes priority over URL)
        if (photoFile) {
          const photoFormData = new FormData();
          photoFormData.append('photo', photoFile);
          try {
            await playerAPI.uploadPhoto(playerId, photoFormData);
          } catch (photoError) {
            console.error('Photo upload failed:', photoError);
            toast.error('Player created but photo upload failed');
          }
        } else if (formData.photoUrl && formData.photoUrl.trim()) {
          // If URL provided but no file, update with URL directly
          try {
            await playerAPI.update(playerId, { photo: formData.photoUrl });
          } catch (urlError) {
            console.error('Photo URL update failed:', urlError);
          }
        }
        
        toast.success('Player added successfully');
      }
      resetForm();
      fetchPlayers();
    } catch (error) { 
      toast.error(error.response?.data?.error || (editingPlayerId ? 'Failed to update player' : 'Failed to add player')); 
    } finally {
      setSubmitting(false);
    }
  };

  // Download CSV template
  const handleDownloadTemplate = () => {
    const template = `name,Email Address,Phone Number,Date of Birth,Location,Player Profile Photo,role,basePrice,battingStyle,bowlingStyle
Virat Kohli,virat@example.com,9876543210,05/11/1988,Delhi,https://example.com/virat.jpg,BAT,2000000,right_hand,right_arm_medium
Jasprit Bumrah,bumrah@example.com,9876543211,06/12/1993,Mumbai,https://example.com/bumrah.jpg,BOWL,1500000,right_hand,right_arm_fast
Hardik Pandya,hardik@example.com,9876543212,11/10/1993,Baroda,https://example.com/hardik.jpg,AR,1800000,right_hand,right_arm_medium
MS Dhoni,dhoni@example.com,9876543213,07/07/1981,Ranchi,https://example.com/dhoni.jpg,WK,1500000,right_hand,none`;
    
    const blob = new Blob([template], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'player-template.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
    toast.success('Template downloaded!');
  };

  const handleBulkUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const formData = new FormData();
    formData.append('file', file);
    try {
      const res = await playerAPI.bulkUpload(selectedTournament, formData);
      toast.success(`${res.data.data.created} players imported`);
      fetchPlayers();
    } catch (error) { toast.error('Failed to import'); }
    e.target.value = '';
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this player?')) return;
    try { await playerAPI.delete(id); toast.success('Player deleted'); fetchPlayers(); }
    catch (error) { toast.error(error.response?.data?.error || 'Failed to delete'); }
  };

  const formatPrice = (amt) => amt >= 100000 ? `₹${(amt / 100000).toFixed(1)}L` : `₹${amt.toLocaleString()}`;

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Manage Players</h1>
        {selectedTournament && (
          <div className="flex gap-2 flex-wrap">
            <button 
              onClick={handleDownloadPDF} 
              disabled={downloading || players.length === 0}
              className="btn btn-success"
            >
              {downloading ? (
                <span className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full mr-2" />
              ) : (
                <Download className="w-4 h-4 mr-2" />
              )}
              Download PDF
            </button>
            <button 
              onClick={handleDownloadTemplate}
              className="btn btn-info"
              title="Download CSV template with player photo support"
            >
              <FileText className="w-4 h-4 mr-2" />CSV Template
            </button>
            <label className="btn btn-secondary cursor-pointer">
              <Upload className="w-4 h-4 mr-2" />Import CSV
              <input type="file" accept=".csv" onChange={handleBulkUpload} className="hidden" />
            </label>
            <button onClick={() => setShowForm(true)} className="btn btn-primary">
              <Plus className="w-4 h-4 mr-2" />Add Player
            </button>
          </div>
        )}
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
          <h3 className="text-lg font-semibold mb-4">{editingPlayerId ? 'Edit Player' : 'Add New Player'}</h3>
          <form onSubmit={handleSubmit}>
            <div className="grid md:grid-cols-5 gap-4">
              {/* Photo Upload */}
              <div className="md:col-span-1">
                <label className="label">Profile Photo</label>
                <div className="flex flex-col items-center">
                  <div 
                    className="relative w-24 h-24 rounded-full bg-gray-100 border-2 border-dashed border-gray-300 flex items-center justify-center overflow-hidden cursor-pointer hover:border-primary-500 transition-colors"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    {photoPreview ? (
                      <>
                        <img src={photoPreview} alt="Preview" className="w-full h-full object-cover" />
                        <button 
                          type="button"
                          onClick={(e) => { e.stopPropagation(); clearPhoto(); }}
                          className="absolute top-0 right-0 bg-red-500 text-white rounded-full p-1 hover:bg-red-600"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </>
                    ) : (
                      <div className="text-center">
                        <Camera className="w-8 h-8 text-gray-400 mx-auto" />
                        <span className="text-xs text-gray-500 mt-1">Add Photo</span>
                      </div>
                    )}
                  </div>
                  <input 
                    ref={fileInputRef}
                    type="file" 
                    accept="image/*" 
                    onChange={handlePhotoChange} 
                    className="hidden" 
                  />
                  <p className="text-xs text-gray-500 mt-2 text-center">Max 5MB<br/>JPG, PNG</p>
                  
                  <div className="mt-3 border-t pt-3">
                    <label className="label text-xs">Or Paste Photo URL</label>
                    <input 
                      type="text" 
                      className="input text-xs" 
                      placeholder="https://example.com/photo.jpg"
                      value={formData.photoUrl || ''} 
                      onChange={(e) => handlePhotoUrlChange(e.target.value)}
                    />
                    <p className="text-xs text-gray-400 mt-1">Direct link to photo</p>
                  </div>
                </div>
              </div>
              
              {/* Player Details */}
              <div className="md:col-span-4 grid md:grid-cols-4 gap-4">
                <div className="md:col-span-2">
                  <label className="label">Player Name *</label>
                  <input 
                    className="input" 
                    placeholder="Enter player name"
                    value={formData.name} 
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })} 
                    required 
                  />
                </div>
                <div>
                  <label className="label">Role</label>
                  <select className="input" value={formData.role} onChange={(e) => setFormData({ ...formData, role: e.target.value })}>
                    <option value="BAT">Batsman</option>
                    <option value="BOWL">Bowler</option>
                    <option value="AR">All-rounder</option>
                    <option value="WK">Wicket-keeper</option>
                  </select>
                </div>
                <div>
                  <label className="label">Location</label>
                  <input 
                    type="text" 
                    className="input" 
                    placeholder="e.g., Delhi, Mumbai"
                    value={formData.location} 
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })} 
                  />
                </div>
                <div>
                  <label className="label">Date of Birth</label>
                  <input 
                    type="date" 
                    className="input" 
                    value={formData.dateOfBirth || ''} 
                    onChange={(e) => setFormData({ ...formData, dateOfBirth: e.target.value })} 
                  />
                </div>
                <div>
                  <label className="label">Age</label>
                  <input 
                    type="number" 
                    className="input" 
                    placeholder="Auto-calculated from DOB"
                    value={formData.age || ''} 
                    onChange={(e) => setFormData({ ...formData, age: e.target.value ? parseInt(e.target.value) : '' })} 
                    disabled
                  />
                </div>
                <div>
                  <label className="label">Base Price (₹)</label>
                  <input 
                    type="number" 
                    className="input" 
                    placeholder="100000"
                    value={formData.basePrice} 
                    onChange={(e) => setFormData({ ...formData, basePrice: parseInt(e.target.value) || 0 })} 
                  />
                </div>
                <div>
                  <label className="label">Phone</label>
                  <input 
                    type="text" 
                    className="input" 
                    placeholder="Phone number"
                    value={formData.phone || ''} 
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })} 
                  />
                </div>
                <div>
                  <label className="label">Email</label>
                  <input 
                    type="email" 
                    className="input" 
                    placeholder="Email address"
                    value={formData.email || ''} 
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })} 
                  />
                </div>
                <div>
                  <label className="label">Batting Style</label>
                  <select className="input" value={formData.battingStyle || ''} onChange={(e) => setFormData({ ...formData, battingStyle: e.target.value })}>
                    <option value="">Select</option>
                    <option value="right_hand">Right Hand</option>
                    <option value="left_hand">Left Hand</option>
                  </select>
                </div>
                <div>
                  <label className="label">Bowling Style</label>
                  <select className="input" value={formData.bowlingStyle || ''} onChange={(e) => setFormData({ ...formData, bowlingStyle: e.target.value })}>
                    <option value="">Select</option>
                    <option value="right_arm_fast">Right Arm Fast</option>
                    <option value="left_arm_fast">Left Arm Fast</option>
                    <option value="right_arm_medium">Right Arm Medium</option>
                    <option value="left_arm_medium">Left Arm Medium</option>
                    <option value="right_arm_spin">Right Arm Spin</option>
                    <option value="left_arm_spin">Left Arm Spin</option>
                    <option value="none">None</option>
                  </select>
                </div>
              </div>
            </div>
            
            <div className="flex gap-2 mt-6 pt-4 border-t">
              <button type="submit" className="btn btn-primary" disabled={submitting}>
                {submitting ? (editingPlayerId ? 'Updating...' : 'Adding...') : (editingPlayerId ? 'Update Player' : 'Add Player')}
              </button>
              <button type="button" onClick={resetForm} className="btn btn-secondary">
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {selectedTournament && (
        <div className="card overflow-hidden">
          {loading ? <div className="p-8 text-center">Loading...</div> : players.length > 0 ? (
            <>
              <div className="bg-gray-50 px-6 py-3 border-b flex justify-between items-center">
                <h3 className="font-semibold text-gray-700">Players List</h3>
                <div className="flex items-center gap-3">
                  <input
                    type="text"
                    className="input input-sm"
                    placeholder="Search by name or email"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                  <span className="text-sm text-gray-600">Total: <strong>{players.length}</strong> players</span>
                </div>
              </div>
              <table className="table">
              <thead><tr><th>Player</th><th>Role</th><th>DOB</th><th>Location</th><th>Base Price</th><th>Status</th><th>Team</th><th></th></tr></thead>
              <tbody>
                {players.map((p) => (
                  <tr key={p._id}>
                    <td>
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center overflow-hidden flex-shrink-0">
                          {p.photo ? (
                            <img src={p.photo} alt={p.name} className="w-full h-full object-cover" />
                          ) : (
                            <User className="w-5 h-5 text-gray-400" />
                          )}
                        </div>
                        <span className="font-medium">{p.name}</span>
                      </div>
                    </td>
                    <td><span className="badge badge-primary">{p.role}</span></td>
                    <td><span className="text-xs">{p.dateOfBirth ? new Date(p.dateOfBirth).toLocaleDateString('en-GB') : '-'}</span></td>
                    <td><span className="text-sm">{p.location || '-'}</span></td>
                    <td>{formatPrice(p.basePrice)}</td>
                    <td><span className={`badge ${p.status === 'sold' ? 'badge-success' : p.status === 'unsold' ? 'badge-danger' : 'badge-gray'}`}>{p.status}</span></td>
                    <td>{p.team?.shortName || '-'}</td>
                    <td>
                      <div className="flex gap-1">
                        <button onClick={() => handleEditPlayer(p)} className="p-2 hover:bg-blue-100 rounded text-blue-600" title="Edit player">
                          <Edit className="w-4 h-4" />
                        </button>
                        <button onClick={() => handleDelete(p._id)} className="p-2 hover:bg-red-100 rounded text-red-600" title="Delete player">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            </>
          ) : <div className="p-8 text-center text-gray-500">No players yet</div>}
        </div>
      )}
    </div>
  );
};

export default ManagePlayers;
