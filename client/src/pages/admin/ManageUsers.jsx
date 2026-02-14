import { useEffect, useState } from 'react';
import { userAPI } from '../../services/api';
import { Search, Shield, UserX } from 'lucide-react';
import toast from 'react-hot-toast';

const ManageUsers = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');

  useEffect(() => { fetchUsers(); }, [roleFilter]);

  const fetchUsers = async () => {
    setLoading(true);
    try { const res = await userAPI.getAll({ role: roleFilter }); setUsers(res.data.data); }
    catch (error) { toast.error('Failed to fetch users'); }
    finally { setLoading(false); }
  };

  const handleRoleChange = async (userId, newRole) => {
    try { await userAPI.updateRole(userId, newRole); toast.success('Role updated'); fetchUsers(); }
    catch (error) { toast.error(error.response?.data?.error || 'Failed to update role'); }
  };

  const handleToggleStatus = async (userId) => {
    try { await userAPI.toggleStatus(userId); toast.success('Status updated'); fetchUsers(); }
    catch (error) { toast.error(error.response?.data?.error || 'Failed to update status'); }
  };

  const filteredUsers = users.filter(u => u.name.toLowerCase().includes(search.toLowerCase()) || u.email.toLowerCase().includes(search.toLowerCase()));

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Manage Users</h1>

      <div className="card p-4 mb-6 flex flex-col sm:flex-row gap-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input type="text" placeholder="Search users..." value={search} onChange={(e) => setSearch(e.target.value)} className="input pl-10" />
        </div>
        <select className="input sm:w-40" value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}>
          <option value="">All Roles</option>
          <option value="admin">Admin</option>
          <option value="auctioneer">Auctioneer</option>
          <option value="team_owner">Team Owner</option>
          <option value="scorer">Scorer</option>
          <option value="viewer">Viewer</option>
        </select>
      </div>

      <div className="card overflow-hidden">
        {loading ? <div className="p-8 text-center">Loading...</div> : (
          <table className="table">
            <thead><tr><th>User</th><th>Email</th><th>Role</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>
              {filteredUsers.map((user) => (
                <tr key={user._id}>
                  <td className="font-medium">{user.name}</td>
                  <td>{user.email}</td>
                  <td>
                    <select className="input py-1 text-sm w-32" value={user.role} onChange={(e) => handleRoleChange(user._id, e.target.value)}>
                      <option value="admin">Admin</option>
                      <option value="auctioneer">Auctioneer</option>
                      <option value="team_owner">Team Owner</option>
                      <option value="scorer">Scorer</option>
                      <option value="viewer">Viewer</option>
                    </select>
                  </td>
                  <td><span className={`badge ${user.isActive ? 'badge-success' : 'badge-danger'}`}>{user.isActive ? 'Active' : 'Inactive'}</span></td>
                  <td>
                    <button onClick={() => handleToggleStatus(user._id)} className={`btn ${user.isActive ? 'btn-danger' : 'btn-success'} text-xs py-1 px-2`}>
                      {user.isActive ? <><UserX className="w-3 h-3 mr-1" />Deactivate</> : 'Activate'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

export default ManageUsers;
