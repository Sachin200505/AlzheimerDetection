import React, { useState } from 'react';
import { User, Mail, Lock, ShieldCheck, AlertCircle, Save, Fingerprint, KeyRound } from 'lucide-react';
import { updateProfile } from '../api';

const Settings = ({ user, onUpdate }) => {
    const [name, setName] = useState(user?.name || '');
    const [email, setEmail] = useState(user?.email || '');
    const [currentPassword, setCurrentPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    // Robust identity handling
    const userIdentity = user?.username || user?.email || 'admin';

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setSuccess('');

        if (!currentPassword) {
            setError('Please provide your Current Password to save changes.');
            return;
        }

        if (newPassword && newPassword !== confirmPassword) {
            setError('The new passwords you entered do not match.');
            return;
        }

        setLoading(true);
        try {
            const result = await updateProfile({
                username: userIdentity,
                current_password: currentPassword,
                name,
                email,
                new_password: newPassword || null
            });

            if (result.success) {
                setSuccess('Success! Your clinical profile has been updated in the database.');
                onUpdate(result.user);
                setCurrentPassword('');
                setNewPassword('');
                setConfirmPassword('');
            }
        } catch (err) {
            const errorMsg = err.response?.data?.message || 'Update failed. Please check your current password.';
            setError(errorMsg);
            console.error("Settings Update Failed:", err.response?.data);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="settings-page animate-fade-in-up">
            <div className="mb-5 d-flex align-items-center gap-3">
                <div className="p-3 rounded-circle bg-white shadow-sm border border-light">
                    <Fingerprint size={28} className="text-primary" />
                </div>
                <div>
                    <h1 className="h1-premium m-0">Physician Settings</h1>
                    <p className="body-premium text-muted m-0">Securely manage your clinical account and credentials</p>
                </div>
            </div>

            <div className="row g-4">
                <div className="col-xl-8">
                    <div className="premium-card p-4 p-md-5">
                        {error && (
                            <div className="p-4 mb-4 rounded-4 d-flex align-items-center gap-3" 
                                 style={{ background: '#FFF1F2', border: '1px solid #FFE4E6', color: '#E11D48' }}>
                                <AlertCircle size={20} />
                                <span className="body-premium fw-bold">{error}</span>
                            </div>
                        )}

                        {success && (
                            <div className="p-4 mb-4 rounded-4 d-flex align-items-center gap-3" 
                                 style={{ background: '#F0FDF4', border: '1px solid #DCFCE7', color: '#16A34A' }}>
                                <ShieldCheck size={20} />
                                <span className="body-premium fw-bold">{success}</span>
                            </div>
                        )}

                        <form onSubmit={handleSubmit} autoComplete="off">
                            {/* Profile Details Section */}
                            <div className="row g-4 mb-5">
                                <div className="col-12 mb-2">
                                    <h4 className="h3-premium border-bottom pb-2">Profile Details</h4>
                                </div>
                                <div className="col-md-6">
                                    <label className="x-small fw-bold text-muted text-uppercase mb-2 d-block">Full Name</label>
                                    <div className="position-relative">
                                        <User size={18} className="position-absolute start-0 top-50 translate-middle-y ms-3 text-muted opacity-40" />
                                        <input
                                            type="text"
                                            className="premium-input ps-5 py-3 bg-light w-100 rounded-4"
                                            value={name}
                                            onChange={(e) => setName(e.target.value)}
                                            placeholder="Enter your full name"
                                            required
                                        />
                                    </div>
                                </div>
                                <div className="col-md-6">
                                    <label className="x-small fw-bold text-muted text-uppercase mb-2 d-block">Login Email</label>
                                    <div className="position-relative">
                                        <Mail size={18} className="position-absolute start-0 top-50 translate-middle-y ms-3 text-muted opacity-40" />
                                        <input
                                            type="email"
                                            className="premium-input ps-5 py-3 bg-light w-100 rounded-4"
                                            value={email}
                                            onChange={(e) => setEmail(e.target.value)}
                                            placeholder="Enter clinical email"
                                            required
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* Password Section */}
                            <div className="row g-4 mb-5">
                                <div className="col-12 mb-2">
                                    <h4 className="h3-premium border-bottom pb-2">Update Password</h4>
                                    <p className="x-small text-muted">Leave these fields blank if you do not wish to change your password.</p>
                                </div>
                                <div className="col-md-6">
                                    <label className="x-small fw-bold text-muted text-uppercase mb-2 d-block">New Password</label>
                                    <div className="position-relative">
                                        <Lock size={18} className="position-absolute start-0 top-50 translate-middle-y ms-3 text-muted opacity-40" />
                                        <input
                                            type="password"
                                            className="premium-input ps-5 py-3 bg-light w-100 rounded-4"
                                            value={newPassword}
                                            onChange={(e) => setNewPassword(e.target.value)}
                                            placeholder="Enter new password"
                                            autoComplete="new-password"
                                        />
                                    </div>
                                </div>
                                <div className="col-md-6">
                                    <label className="x-small fw-bold text-muted text-uppercase mb-2 d-block">Confirm Password</label>
                                    <div className="position-relative">
                                        <Lock size={18} className="position-absolute start-0 top-50 translate-middle-y ms-3 text-muted opacity-40" />
                                        <input
                                            type="password"
                                            className="premium-input ps-5 py-3 bg-light w-100 rounded-4"
                                            value={confirmPassword}
                                            onChange={(e) => setConfirmPassword(e.target.value)}
                                            placeholder="Repeat new password"
                                            autoComplete="new-password"
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* Verification Section - AT THE END BUT CLEAN */}
                            <div className="col-12 mt-5">
                                <div className="p-4 rounded-4 bg-white border" style={{ borderColor: '#E2E8F0 shadow-sm' }}>
                                    <label className="small-premium fw-bold text-dark text-uppercase mb-3 d-block letter-spacing-1">Current Password</label>
                                    <div className="position-relative">
                                        <KeyRound size={18} className="position-absolute start-0 top-50 translate-middle-y ms-3 text-muted opacity-40" />
                                        <input
                                            type="password"
                                            className="premium-input ps-5 py-3 w-100 bg-white"
                                            style={{ border: '2px solid #F1F5F9' }}
                                            placeholder="Required to authorize changes"
                                            value={currentPassword}
                                            onChange={(e) => setCurrentPassword(e.target.value)}
                                            required
                                            autoComplete="one-time-code"
                                        />
                                    </div>
                                    <p className="x-small text-muted mt-2 mb-0">For your security, please verify your identity to push these updates to the database.</p>
                                </div>
                            </div>

                            <button
                                type="submit"
                                className="premium-btn w-100 py-3 mt-4 rounded-4 shadow-lg d-flex align-items-center justify-content-center gap-2"
                                style={{ background: '#0F172A', color: 'white' }}
                                disabled={loading}
                            >
                                {loading ? (
                                    <div className="spinner-border spinner-border-sm text-white" role="status"></div>
                                ) : (
                                    <><Save size={20} /> Commit Profile Changes</>
                                )}
                            </button>
                        </form>
                    </div>
                </div>

                <div className="col-xl-4 d-none d-xl-block">
                    <div className="premium-card bg-light border-0 p-4">
                        <h4 className="small-premium fw-bold mb-3 uppercase text-primary">Session Info</h4>
                        <div className="small-premium text-muted mb-4 lh-lg">
                            Active User: <span className="fw-bold text-dark">{userIdentity}</span>
                            <br />
                            Role: <span className="fw-bold text-dark">{user?.role || 'Staff'}</span>
                        </div>
                        <div className="alert alert-premium-blue border-0 rounded-4 p-4">
                            <ShieldCheck size={20} className="mb-3 text-primary d-block" />
                            <p className="small-premium text-dark fw-bold italic mb-1">
                                "The security of patient data is the foundation of digital trust in modern medicine."
                            </p>
                            <span className="x-small text-muted opacity-60">— Clinical Security Protocol</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Settings;
