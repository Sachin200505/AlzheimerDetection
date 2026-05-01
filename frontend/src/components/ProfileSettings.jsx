import React, { useState } from 'react';
import { X, User, Mail, Lock, ShieldCheck, AlertCircle, Save } from 'lucide-react';
import { updateProfile } from '../api';

const ProfileSettings = ({ user, onClose, onUpdate }) => {
    const [name, setName] = useState(user?.name || '');
    const [email, setEmail] = useState(user?.email || '');
    const [currentPassword, setCurrentPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setSuccess('');

        if (!currentPassword) {
            setError('Please enter your current password to verify changes.');
            return;
        }

        if (newPassword && newPassword !== confirmPassword) {
            setError('New passwords do not match.');
            return;
        }

        setLoading(true);
        try {
            const result = await updateProfile({
                username: user.username,
                current_password: currentPassword,
                name,
                email,
                new_password: newPassword || null
            });

            if (result.success) {
                setSuccess('Profile updated successfully!');
                onUpdate(result.user);
                setCurrentPassword('');
                setNewPassword('');
                setConfirmPassword('');
                setTimeout(onClose, 1500);
            }
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to update profile. Check current password.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="modal-overlay d-flex align-items-center justify-content-center p-3" 
             style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.4)', zIndex: 2000, backdropFilter: 'blur(10px)' }}>
            <div className="premium-card animate-fade-in-up w-100 p-0 overflow-hidden" style={{ maxWidth: '500px', borderRadius: '24px' }}>
                <div className="p-4 d-flex justify-content-between align-items-center border-bottom bg-white">
                    <div className="d-flex align-items-center gap-3">
                        <div className="p-2 rounded-3 bg-premium-info">
                            <ShieldCheck size={20} className="text-primary" />
                        </div>
                        <h3 className="h3-premium m-0">Physician Profile</h3>
                    </div>
                    <button onClick={onClose} className="btn btn-light rounded-circle shadow-sm border-0"><X size={20} /></button>
                </div>

                <form onSubmit={handleSubmit} className="p-4">
                    {error && (
                        <div className="p-3 mb-4 rounded-3 d-flex align-items-center gap-3" style={{ background: '#FEF2F2', border: '1px solid #FEE2E2', color: '#DC2626' }}>
                            <AlertCircle size={18} />
                            <span className="small-premium fw-bold">{error}</span>
                        </div>
                    )}

                    {success && (
                        <div className="p-3 mb-4 rounded-3 d-flex align-items-center gap-3" style={{ background: '#F0FDF4', border: '1px solid #DCFCE7', color: '#16A34A' }}>
                            <ShieldCheck size={18} />
                            <span className="small-premium fw-bold">{success}</span>
                        </div>
                    )}

                    <div className="mb-4">
                        <label className="x-small fw-bold text-muted text-uppercase mb-2 d-block opacity-60">Full Name</label>
                        <div className="position-relative">
                            <User size={16} className="position-absolute start-0 top-50 translate-middle-y ms-3 text-muted opacity-40" />
                            <input
                                type="text"
                                className="premium-input ps-5 py-2 fw-semibold w-100 bg-light"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                required
                            />
                        </div>
                    </div>

                    <div className="mb-4">
                        <label className="x-small fw-bold text-muted text-uppercase mb-2 d-block opacity-60">Email Address</label>
                        <div className="position-relative">
                            <Mail size={16} className="position-absolute start-0 top-50 translate-middle-y ms-3 text-muted opacity-40" />
                            <input
                                type="email"
                                className="premium-input ps-5 py-2 fw-semibold w-100 bg-light"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                required
                            />
                        </div>
                    </div>

                    <div className="p-3 rounded-4 mb-4 border border-blue-50" style={{ background: '#F8FAFF' }}>
                        <div className="d-flex align-items-center gap-2 mb-3">
                            <Lock size={14} className="text-primary" />
                            <span className="x-small fw-bold text-primary text-uppercase">Security Update</span>
                        </div>
                        
                        <div className="mb-3">
                            <input
                                type="password"
                                className="premium-input py-2 px-3 w-100 bg-white"
                                placeholder="New Password (optional)"
                                value={newPassword}
                                onChange={(e) => setNewPassword(e.target.value)}
                            />
                        </div>
                        
                        {newPassword && (
                            <div className="mb-0">
                                <input
                                    type="password"
                                    className="premium-input py-2 px-3 w-100 bg-white"
                                    placeholder="Confirm New Password"
                                    value={confirmPassword}
                                    onChange={(e) => setConfirmPassword(e.target.value)}
                                />
                            </div>
                        )}
                    </div>

                    <div className="mb-5 pt-2 border-top">
                        <label className="x-small fw-bold text-danger text-uppercase mb-2 d-block">Verification Required</label>
                        <input
                            type="password"
                            className="premium-input py-3 px-3 w-100"
                            style={{ border: '1.5px solid #EF4444', background: '#FFF' }}
                            placeholder="Current Password"
                            value={currentPassword}
                            onChange={(e) => setCurrentPassword(e.target.value)}
                            required
                        />
                    </div>

                    <button
                        type="submit"
                        className="premium-btn w-100 py-3 d-flex align-items-center justify-content-center gap-2 rounded-4"
                        style={{ background: '#0F172A', color: 'white' }}
                        disabled={loading}
                    >
                        {loading ? (
                            <div className="spinner-border spinner-border-sm text-white" role="status"></div>
                        ) : (
                            <><Save size={18} /> Commit Profile Changes</>
                        )}
                    </button>
                </form>
            </div>
        </div>
    );
};

export default ProfileSettings;
