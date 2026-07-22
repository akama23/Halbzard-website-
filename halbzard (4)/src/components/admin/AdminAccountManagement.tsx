import React, { useState, useEffect } from 'react';
import { 
  Plus, Search, Edit2, Trash2, Lock, Shield, Activity, 
  UserCheck, UserMinus, Key, RefreshCw, AlertCircle, Check, HelpCircle, Save
} from 'lucide-react';
import { Profile } from '../../types';

interface AdminAccountManagementProps {
  currentProfile: Profile;
}

interface AdminLoginHistory {
  id: string;
  admin_id: string;
  admin_name: string;
  login_time: string;
  logout_time: string | null;
  ip_address: string;
  browser: string;
  operating_system: string;
  device: string;
  status: 'Success' | 'Failed';
}

const ROLES = [
  'Owner Admin',
  'Super Admin',
  'Manager',
  'Warehouse',
  'Order Manager',
  'Support',
  'Content Editor',
  'Printer Operator',
  'Read Only'
];

const PERMISSIONS = [
  'Manage Products',
  'Manage Orders',
  'Manage Customers',
  'Manage Coupons',
  'Manage Reports',
  'Manage Database',
  'Manage Settings',
  'Manage Administrators',
  'Print Orders',
  'View Analytics',
  'Export Data'
];

export default function AdminAccountManagement({ currentProfile }: AdminAccountManagementProps) {
  const [activeSubTab, setActiveSubTab] = useState<'list' | 'history' | 'roles'>('list');
  const [admins, setAdmins] = useState<Profile[]>([]);
  const [history, setHistory] = useState<AdminLoginHistory[]>([]);
  const [rolePermissions, setRolePermissions] = useState<Record<string, string[]>>({});
  
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  
  const [searchTerm, setSearchTerm] = useState('');
  
  // Modals state
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isResetModalOpen, setIsResetModalOpen] = useState(false);
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  
  const [selectedAdmin, setSelectedAdmin] = useState<Profile | null>(null);
  
  // Form fields
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [role, setRole] = useState('Read Only');
  const [status, setStatus] = useState<'Active' | 'Disabled'>('Active');
  const [notes, setNotes] = useState('');
  const [passStrength, setPassStrength] = useState({ score: 0, label: 'Very Weak', color: 'bg-stone-200' });
  const [passwordConfirmRequired, setPasswordConfirmRequired] = useState(false);

  // Check if current user is Owner Admin
  const isOwner = currentProfile?.id === 'usr_admin_1' || currentProfile?.role === 'Owner Admin';

  const fetchAllData = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const adminToken = localStorage.getItem('halbzard_admin_token') || '';
      const headers = {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${adminToken}`
      };

      const [adminsRes, historyRes, permissionsRes] = await Promise.all([
        fetch('/api/admin/accounts', { headers }),
        fetch('/api/admin/login-history', { headers }),
        fetch('/api/admin/permissions', { headers })
      ]);

      if (!adminsRes.ok || !historyRes.ok || !permissionsRes.ok) {
        throw new Error('Failed to load secure administrative data.');
      }

      const adminsData = await adminsRes.json();
      const historyData = await historyRes.json();
      const permissionsData = await permissionsRes.json();

      setAdmins(adminsData.admins || []);
      setHistory(historyData.history || []);
      setRolePermissions(permissionsData.permissions || {});
    } catch (err: any) {
      setError(err.message || 'Authorization failed. Only Owner Admin is permitted.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllData();
  }, [currentProfile]);

  // Handle password strength calculation
  useEffect(() => {
    if (!password) {
      setPassStrength({ score: 0, label: 'Very Weak', color: 'bg-stone-100' });
      return;
    }
    let score = 0;
    if (password.length >= 6) score += 1;
    if (password.length >= 10) score += 1;
    if (/[A-Z]/.test(password)) score += 1;
    if (/[0-9]/.test(password)) score += 1;
    if (/[^A-Za-z0-9]/.test(password)) score += 1;

    let label = 'Very Weak';
    let color = 'bg-red-500';
    if (score >= 4) {
      label = 'Strong';
      color = 'bg-emerald-500';
    } else if (score >= 2) {
      label = 'Medium';
      color = 'bg-amber-500';
    }
    setPassStrength({ score, label, color });
  }, [password]);

  const showToastSuccess = (msg: string) => {
    setSuccess(msg);
    setTimeout(() => setSuccess(null), 4000);
  };

  const showToastError = (msg: string) => {
    setError(msg);
    setTimeout(() => setError(null), 5000);
  };

  // Create Admin
  const handleCreateAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName || !phone || !password) {
      showToastError('Please fill in all required fields.');
      return;
    }
    if (password !== confirmPassword) {
      showToastError('Passwords do not match.');
      return;
    }

    try {
      const adminToken = localStorage.getItem('halbzard_admin_token') || '';
      const res = await fetch('/api/admin/accounts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${adminToken}`
        },
        body: JSON.stringify({ fullName, phone, password, role, status, notes })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to create administrator.');

      showToastSuccess(`Administrator ${fullName} created successfully.`);
      setIsCreateModalOpen(false);
      resetForm();
      fetchAllData();
    } catch (err: any) {
      showToastError(err.message);
    }
  };

  // Edit Admin
  const handleEditAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAdmin) return;

    try {
      const adminToken = localStorage.getItem('halbzard_admin_token') || '';
      const res = await fetch(`/api/admin/accounts/${selectedAdmin.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${adminToken}`
        },
        body: JSON.stringify({ fullName, phone, role, status, notes })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update administrator.');

      showToastSuccess(`Administrator ${fullName} updated successfully.`);
      setIsEditModalOpen(false);
      resetForm();
      fetchAllData();
    } catch (err: any) {
      showToastError(err.message);
    }
  };

  // Reset Password
  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAdmin || !password) return;
    if (password !== confirmPassword) {
      showToastError('Passwords do not match.');
      return;
    }

    try {
      const adminToken = localStorage.getItem('halbzard_admin_token') || '';
      const res = await fetch(`/api/admin/accounts/${selectedAdmin.id}/reset-password`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${adminToken}`
        },
        body: JSON.stringify({ password })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to reset password.');

      showToastSuccess(`Password for ${selectedAdmin.full_name} has been securely reset.`);
      setIsResetModalOpen(false);
      resetForm();
    } catch (err: any) {
      showToastError(err.message);
    }
  };

  // Delete Admin
  const handleDeleteAdmin = async () => {
    if (!selectedAdmin) return;
    if (selectedAdmin.id === 'usr_admin_1') {
      showToastError('Owner Admin account can never be deleted.');
      return;
    }

    try {
      const adminToken = localStorage.getItem('halbzard_admin_token') || '';
      const res = await fetch(`/api/admin/accounts/${selectedAdmin.id}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${adminToken}`
        }
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to delete administrator.');

      showToastSuccess(`Administrator account deleted successfully.`);
      setIsDeleteConfirmOpen(false);
      setSelectedAdmin(null);
      fetchAllData();
    } catch (err: any) {
      showToastError(err.message);
    }
  };

  // Toggle Admin Status (Enable / Disable)
  const handleToggleStatus = async (admin: Profile) => {
    if (admin.id === 'usr_admin_1') {
      showToastError('Owner Admin account can never be disabled.');
      return;
    }

    try {
      const adminToken = localStorage.getItem('halbzard_admin_token') || '';
      const res = await fetch(`/api/admin/accounts/${admin.id}/toggle-status`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${adminToken}`
        }
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to toggle account status.');

      showToastSuccess(`Administrator status updated successfully.`);
      fetchAllData();
    } catch (err: any) {
      showToastError(err.message);
    }
  };

  // Save customized role permissions
  const handleSavePermissions = async () => {
    try {
      const adminToken = localStorage.getItem('halbzard_admin_token') || '';
      const res = await fetch('/api/admin/permissions', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${adminToken}`
        },
        body: JSON.stringify({ permissions: rolePermissions })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update custom permissions.');

      showToastSuccess('Role permissions saved successfully and updated across the enterprise.');
    } catch (err: any) {
      showToastError(err.message);
    }
  };

  const handlePermissionChange = (roleName: string, permissionName: string, checked: boolean) => {
    setRolePermissions(prev => {
      const currentRolePerms = prev[roleName] || [];
      const updated = checked 
        ? [...currentRolePerms, permissionName]
        : currentRolePerms.filter(p => p !== permissionName);
      return { ...prev, [roleName]: updated };
    });
  };

  const resetForm = () => {
    setFullName('');
    setPhone('');
    setPassword('');
    setConfirmPassword('');
    setRole('Read Only');
    setStatus('Active');
    setNotes('');
    setPasswordConfirmRequired(false);
  };

  const openCreateModal = () => {
    resetForm();
    setIsCreateModalOpen(true);
  };

  const openEditModal = (admin: Profile) => {
    setSelectedAdmin(admin);
    setFullName(admin.full_name);
    setPhone(admin.phone);
    setRole(admin.role || 'Read Only');
    setStatus(admin.status || 'Active');
    setNotes(admin.notes || '');
    setIsEditModalOpen(true);
  };

  const openResetModal = (admin: Profile) => {
    setSelectedAdmin(admin);
    setPassword('');
    setConfirmPassword('');
    setIsResetModalOpen(true);
  };

  const openDeleteConfirm = (admin: Profile) => {
    setSelectedAdmin(admin);
    setIsDeleteConfirmOpen(true);
  };

  // Filter admins based on search
  const filteredAdmins = admins.filter(admin => 
    admin.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    admin.phone.includes(searchTerm) ||
    (admin.role || '').toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (!isOwner) {
    return (
      <div className="p-8 text-center bg-stone-50 border border-stone-200">
        <Shield className="h-12 w-12 text-red-500 mx-auto mb-3" />
        <h3 className="text-sm font-bold uppercase tracking-wider text-stone-900">Access Denied</h3>
        <p className="text-xs text-stone-500 font-mono mt-2">
          Only the primary Owner Administrator is authorized to access the Admin Account Management system.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-stone-200 pb-4">
        <div>
          <h2 className="text-sm font-bold uppercase tracking-widest text-stone-900 flex items-center gap-2">
            <Shield className="h-4 w-4 text-stone-900" />
            Admin Account Management
          </h2>
          <p className="text-xs text-stone-500 font-mono mt-1">
            Enterprise role-based security, isolated sessions, and audit history.
          </p>
        </div>
        
        <div className="flex items-center gap-2">
          <button
            onClick={openCreateModal}
            className="flex items-center gap-1.5 bg-stone-950 text-white text-xs font-bold uppercase tracking-wider px-3.5 py-2.5 hover:bg-stone-900 transition-all shadow-sm"
          >
            <Plus className="h-4 w-4" />
            Create New Admin
          </button>
        </div>
      </div>

      {/* Notifications */}
      {success && (
        <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-200 p-3.5 text-xs text-emerald-800">
          <Check className="h-4 w-4 shrink-0 animate-bounce" />
          <span>{success}</span>
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 bg-red-50 border border-red-200 p-3.5 text-xs text-red-800">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Navigation Sub-Tabs */}
      <div className="flex border-b border-stone-200 gap-1">
        <button
          onClick={() => setActiveSubTab('list')}
          className={`px-4 py-2.5 text-xs font-semibold uppercase tracking-wider transition-all border-b-2 ${
            activeSubTab === 'list' 
              ? 'border-stone-950 text-stone-950 font-bold' 
              : 'border-transparent text-stone-500 hover:text-stone-800'
          }`}
        >
          Administrator Accounts
        </button>
        <button
          onClick={() => setActiveSubTab('roles')}
          className={`px-4 py-2.5 text-xs font-semibold uppercase tracking-wider transition-all border-b-2 ${
            activeSubTab === 'roles' 
              ? 'border-stone-950 text-stone-950 font-bold' 
              : 'border-transparent text-stone-500 hover:text-stone-800'
          }`}
        >
          Role Permissions Matrix
        </button>
        <button
          onClick={() => setActiveSubTab('history')}
          className={`px-4 py-2.5 text-xs font-semibold uppercase tracking-wider transition-all border-b-2 ${
            activeSubTab === 'history' 
              ? 'border-stone-950 text-stone-950 font-bold' 
              : 'border-transparent text-stone-500 hover:text-stone-800'
          }`}
        >
          Login Security History
        </button>
      </div>

      {loading ? (
        <div className="flex h-64 flex-col items-center justify-center space-y-3">
          <RefreshCw className="h-5 w-5 animate-spin text-stone-400" />
          <span className="text-xs text-stone-500 font-mono">Verifying enterprise security credentials...</span>
        </div>
      ) : (
        <>
          {/* TAB 1: ADMINISTRATORS LIST */}
          {activeSubTab === 'list' && (
            <div className="space-y-4">
              <div className="flex items-center gap-3 bg-stone-50 border border-stone-200 p-3">
                <Search className="h-4 w-4 text-stone-400" />
                <input
                  type="text"
                  placeholder="Search administrators by name, mobile, or role..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full bg-transparent text-xs focus:outline-none"
                />
              </div>

              <div className="overflow-x-auto border border-stone-200 bg-white">
                <table className="w-full border-collapse text-left text-xs font-mono">
                  <thead>
                    <tr className="border-b border-stone-200 bg-stone-50 text-[10px] font-semibold uppercase tracking-wider text-stone-500">
                      <th className="p-3">Administrator</th>
                      <th className="p-3">Role</th>
                      <th className="p-3">Status</th>
                      <th className="p-3">Created</th>
                      <th className="p-3">Last Active</th>
                      <th className="p-3">Account ID</th>
                      <th className="p-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredAdmins.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="p-8 text-center text-stone-400">
                          No administrators found matching search criteria.
                        </td>
                      </tr>
                    ) : (
                      filteredAdmins.map((admin) => (
                        <tr key={admin.id} className="border-b border-stone-100 hover:bg-stone-50/50">
                          <td className="p-3">
                            <div className="font-sans font-bold text-stone-900">{admin.full_name}</div>
                            <div className="text-[10px] text-stone-400 mt-0.5">{admin.phone}</div>
                          </td>
                          <td className="p-3">
                            <span className="inline-flex items-center gap-1 bg-stone-100 text-stone-800 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">
                              <Shield className="h-2.5 w-2.5" />
                              {admin.role || 'Read Only'}
                            </span>
                          </td>
                          <td className="p-3">
                            <span className={`inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider ${
                              admin.status === 'Disabled' ? 'text-red-600' : 'text-emerald-600'
                            }`}>
                              <span className={`h-1.5 w-1.5 rounded-full ${
                                admin.status === 'Disabled' ? 'bg-red-600 animate-pulse' : 'bg-emerald-600'
                              }`} />
                              {admin.status || 'Active'}
                            </span>
                          </td>
                          <td className="p-3 text-stone-400 text-[10px]">
                            {admin.created_at ? new Date(admin.created_at).toLocaleDateString() : 'N/A'}
                          </td>
                          <td className="p-3 text-stone-600 text-[10px]">
                            {admin.last_active ? new Date(admin.last_active).toLocaleString() : 'Never'}
                          </td>
                          <td className="p-3 text-stone-400 text-[10px]">
                            {admin.id}
                          </td>
                          <td className="p-3 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              {/* Enable/Disable Button */}
                              {admin.id !== 'usr_admin_1' && (
                                <button
                                  onClick={() => handleToggleStatus(admin)}
                                  title={admin.status === 'Disabled' ? 'Enable Account' : 'Disable Account'}
                                  className={`p-1.5 border hover:opacity-80 transition-all ${
                                    admin.status === 'Disabled' 
                                      ? 'border-emerald-200 text-emerald-600 bg-emerald-50' 
                                      : 'border-red-200 text-red-600 bg-red-50'
                                  }`}
                                >
                                  {admin.status === 'Disabled' ? <UserCheck className="h-3.5 w-3.5" /> : <UserMinus className="h-3.5 w-3.5" />}
                                </button>
                              )}
                              
                              {/* Reset Password Button */}
                              <button
                                onClick={() => openResetModal(admin)}
                                title="Reset Password"
                                className="p-1.5 border border-stone-200 text-stone-600 bg-white hover:bg-stone-50 transition-all"
                              >
                                <Key className="h-3.5 w-3.5" />
                              </button>

                              {/* Edit Button */}
                              <button
                                onClick={() => openEditModal(admin)}
                                title="Edit Admin Settings"
                                className="p-1.5 border border-stone-200 text-stone-600 bg-white hover:bg-stone-50 transition-all"
                              >
                                <Edit2 className="h-3.5 w-3.5" />
                              </button>

                              {/* Delete Button */}
                              {admin.id !== 'usr_admin_1' && (
                                <button
                                  onClick={() => openDeleteConfirm(admin)}
                                  title="Delete Account"
                                  className="p-1.5 border border-red-100 text-red-600 bg-red-50/50 hover:bg-red-50 transition-all"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 2: ROLE PERMISSIONS MATRIX */}
          {activeSubTab === 'roles' && (
            <div className="space-y-4">
              <div className="bg-stone-50 border border-stone-200 p-4 rounded">
                <h3 className="text-xs font-bold uppercase tracking-wider text-stone-900 mb-1 flex items-center gap-1">
                  <Shield className="h-4 w-4" />
                  Define Permissions by Enterprise Role
                </h3>
                <p className="text-[11px] text-stone-500 font-sans leading-relaxed">
                  Configure specific boundaries for each role. Checkboxes apply globally to all current and future administrators assigned to those roles. Only Owner Admin can edit.
                </p>
              </div>

              <div className="overflow-x-auto border border-stone-200 bg-white">
                <table className="w-full border-collapse text-left text-xs font-mono">
                  <thead>
                    <tr className="border-b border-stone-200 bg-stone-50 text-[10px] font-semibold uppercase tracking-wider text-stone-500">
                      <th className="p-3 sticky left-0 bg-stone-50">Role</th>
                      {PERMISSIONS.map(p => (
                        <th key={p} className="p-3 text-center whitespace-nowrap">{p}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {ROLES.map(r => (
                      <tr key={r} className="border-b border-stone-100 hover:bg-stone-50/50">
                        <td className="p-3 font-bold text-stone-900 sticky left-0 bg-white border-r">
                          {r}
                        </td>
                        {PERMISSIONS.map(p => {
                          const isRoleChecked = (rolePermissions[r] || []).includes(p);
                          const isOwnerRole = r === 'Owner Admin'; // Owner Admin has hardcoded all permissions
                          return (
                            <td key={p} className="p-3 text-center">
                              <input
                                type="checkbox"
                                checked={isOwnerRole || isRoleChecked}
                                disabled={isOwnerRole}
                                onChange={(e) => handlePermissionChange(r, p, e.target.checked)}
                                className="h-3.5 w-3.5 border-stone-300 rounded text-stone-950 focus:ring-stone-950 cursor-pointer disabled:opacity-50"
                              />
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  onClick={handleSavePermissions}
                  className="flex items-center gap-1.5 bg-stone-950 text-white text-xs font-bold uppercase tracking-wider px-5 py-3 hover:bg-stone-900 transition-all shadow-sm"
                >
                  <Save className="h-4 w-4" />
                  Save Permission Configurations
                </button>
              </div>
            </div>
          )}

          {/* TAB 3: LOGIN HISTORY */}
          {activeSubTab === 'history' && (
            <div className="space-y-4">
              <div className="bg-stone-50 border border-stone-200 p-4 rounded">
                <h3 className="text-xs font-bold uppercase tracking-wider text-stone-900 mb-1 flex items-center gap-1.5">
                  <Activity className="h-4 w-4 text-amber-500" />
                  Live Administrator Security Log
                </h3>
                <p className="text-[11px] text-stone-500 font-sans leading-relaxed">
                  Real-time monitoring of active administration logins, IP addresses, OS, browsers, and success/failed login state to prevent unauthorized session attacks.
                </p>
              </div>

              <div className="overflow-x-auto border border-stone-200 bg-white">
                <table className="w-full border-collapse text-left text-xs font-mono">
                  <thead>
                    <tr className="border-b border-stone-200 bg-stone-50 text-[10px] font-semibold uppercase tracking-wider text-stone-500">
                      <th className="p-3">Admin</th>
                      <th className="p-3">Login Time</th>
                      <th className="p-3">IP Address</th>
                      <th className="p-3">Device / OS</th>
                      <th className="p-3">Browser</th>
                      <th className="p-3">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {history.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="p-8 text-center text-stone-400">
                          No administrator login logs recorded in history.
                        </td>
                      </tr>
                    ) : (
                      history.map((log) => (
                        <tr key={log.id} className="border-b border-stone-100 hover:bg-stone-50/50">
                          <td className="p-3 font-bold text-stone-900">
                            {log.admin_name}
                          </td>
                          <td className="p-3 text-stone-600 text-[10px]">
                            {new Date(log.login_time).toLocaleString()}
                          </td>
                          <td className="p-3 text-stone-600 font-mono">
                            {log.ip_address}
                          </td>
                          <td className="p-3 text-stone-600 text-[10px]">
                            {log.device} / {log.operating_system}
                          </td>
                          <td className="p-3 text-stone-400 text-[10px]">
                            {log.browser}
                          </td>
                          <td className="p-3">
                            <span className={`inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider ${
                              log.status === 'Failed' ? 'text-red-600' : 'text-emerald-600'
                            }`}>
                              <span className={`h-1.5 w-1.5 rounded-full ${
                                log.status === 'Failed' ? 'bg-red-600' : 'bg-emerald-600'
                              }`} />
                              {log.status}
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      {/* CREATE NEW ADMIN MODAL */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/40 backdrop-blur-[2px]">
          <div className="w-full max-w-md bg-white border border-stone-200 shadow-xl p-6 relative">
            <h3 className="text-sm font-bold uppercase tracking-widest text-stone-900 border-b pb-3 mb-4">
              + Create New Administrator
            </h3>
            
            <form onSubmit={handleCreateAdmin} className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-stone-500 mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Karwan Ahmad"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full border border-stone-200 px-3 py-2.5 text-xs focus:outline-none focus:border-stone-950 font-sans"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-stone-500 mb-1">
                  Mobile Number
                </label>
                <input
                  type="tel"
                  required
                  placeholder="e.g. 07501234567"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full border border-stone-200 px-3 py-2.5 text-xs focus:outline-none focus:border-stone-950 font-mono"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-stone-500 mb-1">
                    Role
                  </label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    className="w-full border border-stone-200 px-3 py-2.5 text-xs focus:outline-none focus:border-stone-950 bg-white"
                  >
                    {ROLES.filter(r => r !== 'Owner Admin').map(r => (
                      <option key={r} value={r}>{r}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-stone-500 mb-1">
                    Status
                  </label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as 'Active' | 'Disabled')}
                    className="w-full border border-stone-200 px-3 py-2.5 text-xs focus:outline-none focus:border-stone-950 bg-white"
                  >
                    <option value="Active">Active</option>
                    <option value="Disabled">Disabled</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-stone-500 mb-1">
                    Secure Password
                  </label>
                  <input
                    type="password"
                    required
                    placeholder="••••••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    dir="ltr"
                    style={{ direction: 'ltr', textAlign: 'left' }}
                    className="w-full border border-stone-200 px-3 py-2.5 text-xs focus:outline-none focus:border-stone-950 font-mono text-left ltr"
                  />
                  {/* Password Strength Meter */}
                  {password && (
                    <div className="mt-1.5 space-y-1">
                      <div className="flex items-center justify-between text-[9px] font-mono font-bold text-stone-500">
                        <span>Strength: {passStrength.label}</span>
                      </div>
                      <div className="h-1 w-full bg-stone-100 rounded-full overflow-hidden">
                        <div className={`h-full transition-all duration-300 ${passStrength.color}`} style={{ width: `${(passStrength.score + 1) * 20}%` }} />
                      </div>
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-stone-500 mb-1">
                    Confirm Password
                  </label>
                  <input
                    type="password"
                    required
                    placeholder="••••••••••••"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    dir="ltr"
                    style={{ direction: 'ltr', textAlign: 'left' }}
                    className={`w-full border px-3 py-2.5 text-xs focus:outline-none focus:border-stone-950 font-mono text-left ltr ${
                      confirmPassword && password !== confirmPassword ? 'border-red-400' : 'border-stone-200'
                    }`}
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-stone-500 mb-1">
                  Notes (Optional)
                </label>
                <textarea
                  placeholder="Additional security notes..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full border border-stone-200 px-3 py-2.5 text-xs focus:outline-none focus:border-stone-950 font-sans h-16 resize-none"
                />
              </div>

              <div className="flex justify-end gap-2 border-t pt-4 mt-6">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-4 py-2 border border-stone-200 text-stone-600 text-xs font-bold uppercase tracking-wider hover:bg-stone-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-stone-950 text-white text-xs font-bold uppercase tracking-wider hover:bg-stone-900"
                >
                  Create Account
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT ADMIN MODAL */}
      {isEditModalOpen && selectedAdmin && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/40 backdrop-blur-[2px]">
          <div className="w-full max-w-md bg-white border border-stone-200 shadow-xl p-6 relative">
            <h3 className="text-sm font-bold uppercase tracking-widest text-stone-900 border-b pb-3 mb-4">
              Edit Administrator Settings
            </h3>
            
            <form onSubmit={handleEditAdmin} className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-stone-500 mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full border border-stone-200 px-3 py-2.5 text-xs focus:outline-none focus:border-stone-950 font-sans"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-stone-500 mb-1">
                  Mobile Number
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full border border-stone-200 px-3 py-2.5 text-xs focus:outline-none focus:border-stone-950 font-mono"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-stone-500 mb-1">
                    Role
                  </label>
                  <select
                    value={role}
                    disabled={selectedAdmin.id === 'usr_admin_1'}
                    onChange={(e) => setRole(e.target.value)}
                    className="w-full border border-stone-200 px-3 py-2.5 text-xs focus:outline-none focus:border-stone-950 bg-white disabled:opacity-50"
                  >
                    {selectedAdmin.id === 'usr_admin_1' ? (
                      <option value="Owner Admin">Owner Admin</option>
                    ) : (
                      ROLES.filter(r => r !== 'Owner Admin').map(r => (
                        <option key={r} value={r}>{r}</option>
                      ))
                    )}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-stone-500 mb-1">
                    Status
                  </label>
                  <select
                    value={status}
                    disabled={selectedAdmin.id === 'usr_admin_1'}
                    onChange={(e) => setStatus(e.target.value as 'Active' | 'Disabled')}
                    className="w-full border border-stone-200 px-3 py-2.5 text-xs focus:outline-none focus:border-stone-950 bg-white disabled:opacity-50"
                  >
                    <option value="Active">Active</option>
                    <option value="Disabled">Disabled</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-stone-500 mb-1">
                  Notes (Optional)
                </label>
                <textarea
                  placeholder="Additional security notes..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full border border-stone-200 px-3 py-2.5 text-xs focus:outline-none focus:border-stone-950 font-sans h-20 resize-none"
                />
              </div>

              <div className="flex justify-end gap-2 border-t pt-4 mt-6">
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  className="px-4 py-2 border border-stone-200 text-stone-600 text-xs font-bold uppercase tracking-wider hover:bg-stone-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-stone-950 text-white text-xs font-bold uppercase tracking-wider hover:bg-stone-900"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* RESET PASSWORD MODAL */}
      {isResetModalOpen && selectedAdmin && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/40 backdrop-blur-[2px]">
          <div className="w-full max-w-sm bg-white border border-stone-200 shadow-xl p-6 relative">
            <h3 className="text-sm font-bold uppercase tracking-widest text-stone-900 border-b pb-3 mb-4 flex items-center gap-1.5">
              <Key className="h-4 w-4 text-amber-500" />
              Reset Administrator Password
            </h3>
            
            <p className="text-[11px] text-stone-500 font-sans mb-4 leading-relaxed">
              You are resetting the password for <strong className="text-stone-900">{selectedAdmin.full_name}</strong>. The administrator will be required to type their new password on their next manual session sign-in.
            </p>

            <form onSubmit={handleResetPassword} className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-stone-500 mb-1">
                  New Password
                </label>
                <input
                  type="password"
                  required
                  placeholder="••••••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  dir="ltr"
                  style={{ direction: 'ltr', textAlign: 'left' }}
                  className="w-full border border-stone-200 px-3 py-2.5 text-xs focus:outline-none focus:border-stone-950 font-mono text-left ltr"
                />
                {password && (
                  <div className="mt-1.5 space-y-1">
                    <div className="flex items-center justify-between text-[9px] font-mono font-bold text-stone-500">
                      <span>Strength: {passStrength.label}</span>
                    </div>
                    <div className="h-1 w-full bg-stone-100 rounded-full overflow-hidden">
                      <div className={`h-full transition-all duration-300 ${passStrength.color}`} style={{ width: `${(passStrength.score + 1) * 20}%` }} />
                    </div>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-stone-500 mb-1">
                  Confirm Password
                </label>
                <input
                  type="password"
                  required
                  placeholder="••••••••••••"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  dir="ltr"
                  style={{ direction: 'ltr', textAlign: 'left' }}
                  className={`w-full border px-3 py-2.5 text-xs focus:outline-none focus:border-stone-950 font-mono text-left ltr ${
                    confirmPassword && password !== confirmPassword ? 'border-red-400' : 'border-stone-200'
                  }`}
                />
              </div>

              <div className="flex items-center gap-2 bg-stone-50 p-3 border border-stone-200">
                <input
                  type="checkbox"
                  id="confirm-reset"
                  checked={passwordConfirmRequired}
                  onChange={(e) => setPasswordConfirmRequired(e.target.checked)}
                  className="h-3.5 w-3.5 border-stone-300 rounded text-stone-950 focus:ring-stone-950 cursor-pointer"
                />
                <label htmlFor="confirm-reset" className="text-[10px] font-bold uppercase tracking-wider text-stone-600 select-none cursor-pointer">
                  I confirm this password reset request
                </label>
              </div>

              <div className="flex justify-end gap-2 border-t pt-4 mt-6">
                <button
                  type="button"
                  onClick={() => setIsResetModalOpen(false)}
                  className="px-4 py-2 border border-stone-200 text-stone-600 text-xs font-bold uppercase tracking-wider hover:bg-stone-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!passwordConfirmRequired}
                  className="px-4 py-2 bg-stone-950 text-white text-xs font-bold uppercase tracking-wider hover:bg-stone-900 disabled:opacity-50"
                >
                  Reset Password
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION DIALOG */}
      {isDeleteConfirmOpen && selectedAdmin && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/40 backdrop-blur-[2px]">
          <div className="w-full max-w-sm bg-white border border-red-200 shadow-xl p-6 relative">
            <h3 className="text-sm font-bold uppercase tracking-widest text-red-600 border-b pb-3 mb-4 flex items-center gap-2">
              <Trash2 className="h-4 w-4" />
              Delete Administrator Account?
            </h3>
            
            <p className="text-xs text-stone-600 font-sans mb-4 leading-relaxed">
              Are you sure you want to permanently delete the administrator account for <strong className="text-stone-900">{selectedAdmin.full_name}</strong> ({selectedAdmin.phone})? This action cannot be undone.
            </p>

            <div className="flex justify-end gap-2 border-t pt-4 mt-6">
              <button
                type="button"
                onClick={() => setIsDeleteConfirmOpen(false)}
                className="px-4 py-2 border border-stone-200 text-stone-600 text-xs font-bold uppercase tracking-wider hover:bg-stone-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteAdmin}
                className="px-4 py-2 bg-red-600 text-white text-xs font-bold uppercase tracking-wider hover:bg-red-700"
              >
                Permanently Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
