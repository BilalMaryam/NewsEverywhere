import { useState, useEffect } from 'react'
import { FiEdit2, FiTrash2, FiShield, FiUser } from 'react-icons/fi'
import { format } from 'date-fns'
import { adminService } from '../../services/api'
import './AdminPages.css'

const UsersList = () => {
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all')

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const data = await adminService.getUsers(filter)
        setUsers(data || [])
      } catch (error) {
        console.error('Error fetching users:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchUsers()
  }, [filter])

  const handleRoleChange = async (userId, newRole) => {
    try {
      await adminService.updateUserRole(userId, newRole)
      setUsers(users.map(u => u.id === userId ? { ...u, role: newRole } : u))
    } catch (error) {
      console.error('Error updating user role:', error)
    }
  }

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this user?')) {
      try {
        await adminService.deleteUser(id)
        setUsers(users.filter(u => u.id !== id))
      } catch (error) {
        console.error('Error deleting user:', error)
      }
    }
  }

  return (
    <div className="admin-page">
      <div className="admin-page-header">
        <div className="admin-filters">
          <select 
            value={filter} 
            onChange={(e) => setFilter(e.target.value)}
            className="admin-select"
          >
            <option value="all">All Users</option>
            <option value="admin">Admins</option>
            <option value="editor">Editors</option>
            <option value="user">Users</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="admin-loading">Loading users...</div>
      ) : users.length > 0 ? (
        <div className="admin-table-wrapper">
          <table className="admin-table">
            <thead>
              <tr>
                <th>User</th>
                <th>Email</th>
                <th>Role</th>
                <th>Joined</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id}>
                  <td>
                    <div className="user-cell">
                      <div className="user-avatar">
                        {user.name?.charAt(0).toUpperCase()}
                      </div>
                      <span>{user.name}</span>
                    </div>
                  </td>
                  <td>{user.email}</td>
                  <td>
                    <select
                      value={user.role}
                      onChange={(e) => handleRoleChange(user.id, e.target.value)}
                      className="role-select"
                    >
                      <option value="user">User</option>
                      <option value="editor">Editor</option>
                      <option value="admin">Admin</option>
                    </select>
                  </td>
                  <td>
                    {user.createdAt && 
                      format(new Date(user.createdAt), 'MMM d, yyyy')}
                  </td>
                  <td>
                    <div className="action-buttons">
                      <button 
                        onClick={() => handleDelete(user.id)}
                        className="action-btn action-btn--danger"
                        title="Delete"
                      >
                        <FiTrash2 />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="admin-empty">
          <p>No users found.</p>
        </div>
      )}
    </div>
  )
}

export default UsersList












