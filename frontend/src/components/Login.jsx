import React, { useState } from 'react';
import { login as apiLogin } from '../api';
import { BrainCircuit, Lock, User, AlertCircle, ShieldCheck, ArrowRight, Activity } from 'lucide-react';

const Login = ({ onLogin }) => {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        try {
            const data = await apiLogin({ username, password });
            if (data.success) {
                onLogin(data);
            } else {
                setError(data.message || 'Invalid credentials');
            }
        } catch (err) {
            setError('System connection refused. Ensure backend is operational.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="login-container d-flex" style={{ minHeight: '100vh' }}>
            {/* Left Branding Panel */}
            <div className="login-brand-panel d-none d-lg-flex flex-column justify-content-between p-5 position-relative overflow-hidden"
                style={{
                    width: '45%',
                    background: '#0F172A',
                    color: 'white',
                    borderRight: '1px solid rgba(255,255,255,0.08)'
                }}>

                {/* Subtle Neural Grid */}
                <div className="position-absolute w-100 h-100 top-0 start-0 opacity-10" style={{
                    backgroundImage: 'radial-gradient(circle at 2px 2px, rgba(255,255,255,0.1) 1px, transparent 0)',
                    backgroundSize: '24px 24px'
                }}></div>

                {/* Logo Area */}
                <div className="position-relative z-1 d-flex align-items-center gap-3">
                    <div className="p-2 bg-white bg-opacity-10 rounded-4 border border-white border-opacity-10 backdrop-blur d-flex align-items-center justify-content-center shadow-lg">
                        <BrainCircuit size={28} className="text-white" />
                    </div>
                    <span className="h3-premium fw-bold m-0 letter-spacing-1">AlzDetect AI</span>
                </div>

                {/* Main Copy */}
                <div className="position-relative z-1 mb-5 pb-5">
                    <h1 className="display-4 fw-black mb-4 animate-fade-in-up"
                        style={{
                            fontFamily: 'Plus Jakarta Sans',
                            letterSpacing: '-0.04em',
                            lineHeight: '1',
                            fontSize: '4.5rem'
                        }}>
                        Precision.<br />
                        Intelligence.<br />
                        <span style={{ color: '#818CF8' }}>Clarity.</span>
                    </h1>
                    <p className="body-premium text-white opacity-60 mb-5 animate-fade-in-up"
                        style={{
                            maxWidth: '400px',
                            fontSize: '1.2rem',
                            lineHeight: '1.6',
                            animationDelay: '0.1s'
                        }}>
                        Empowering neurologists with advanced machine learning for early and precise stage detection of Alzheimer's pathology.
                    </p>

                    <div className="d-flex align-items-center gap-4 text-white opacity-80 animate-fade-in-up" style={{ animationDelay: '0.2s' }}>
                        <div className="d-flex align-items-center gap-2">
                            <Activity size={18} className="text-info" />
                            <span className="small-premium fw-bold">96.96% Ensemble Accuracy</span>
                        </div>
                        <div className="d-flex align-items-center gap-2">
                            <ShieldCheck size={18} className="text-success" />
                            <span className="small-premium fw-bold">HIPAA Compliant</span>
                        </div>
                    </div>
                </div>

                {/* Footer */}
                <div className="position-relative z-1 x-small fw-bold opacity-50 uppercase letter-spacing-1">
                    &copy; {new Date().getFullYear()} AlzDetect Clinical Systems.
                </div>
            </div>

            {/* Right Auth Panel */}
            <div className="login-auth-panel d-flex flex-column justify-content-center align-items-center flex-grow-1 p-4 p-sm-5 bg-white">
                <div className="w-100 animate-fade-in-up" style={{ maxWidth: '400px' }}>
                    {/* Mobile Logo Only */}
                    <div className="d-lg-none d-flex flex-column align-items-center gap-3 mb-5">
                        <div className="p-3 rounded-4 shadow-sm" style={{ background: 'var(--pr-violet)' }}>
                            <BrainCircuit size={32} className="text-white" />
                        </div>
                        <span className="h1-premium fw-bold m-0" style={{ fontSize: '1.75rem' }}>AlzDetect AI</span>
                    </div>

                    <div className="mb-5 text-center text-lg-start">
                        <h2 className="h1-premium mb-2" style={{ fontSize: '2.2rem' }}>Welcome back</h2>
                        <p className="body-premium text-muted opacity-80">Enter your physician credentials to sign in.</p>
                    </div>

                    {error && (
                        <div className="p-3 rounded-4 mb-4 d-flex align-items-center gap-3 animate-fade-in-up"
                            style={{ background: 'rgba(239, 68, 68, 0.08)', border: '1px solid rgba(239, 68, 68, 0.2)' }}>
                            <AlertCircle size={20} className="text-danger flex-shrink-0" />
                            <span className="small-premium fw-bold text-danger">{error}</span>
                        </div>
                    )}

                    <form onSubmit={handleSubmit}>
                        <div className="mb-4">
                            <label className="x-small fw-bold text-muted text-uppercase mb-2 d-block letter-spacing-1 opacity-70">Email-Id / Username</label>
                            <div className="position-relative">
                                <User size={18} className="position-absolute start-0 top-50 translate-middle-y ms-3 text-muted opacity-40" />
                                <input
                                    type="text"
                                    className="premium-input ps-5 py-3 bg-light border-0 w-100 rounded-4"
                                    placeholder="e.g. dr.smith"
                                    value={username}
                                    onChange={(e) => setUsername(e.target.value)}
                                    required
                                />
                            </div>
                        </div>
                        <div className="mb-5">
                            <label className="x-small fw-bold text-muted text-uppercase mb-2 d-block letter-spacing-1 opacity-70">Security Password</label>
                            <div className="position-relative">
                                <Lock size={18} className="position-absolute start-0 top-50 translate-middle-y ms-3 text-muted opacity-40" />
                                <input
                                    type="password"
                                    className="premium-input ps-5 py-3 bg-light border-0 w-100 rounded-4"
                                    placeholder="••••••••••••"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    required
                                />
                            </div>
                        </div>
                        <button
                            type="submit"
                            className="premium-btn w-100 py-3 mb-4 d-flex align-items-center justify-content-center gap-2 rounded-4 transition-all hover-lift"
                            style={{ background: '#0F172A', color: 'white', fontSize: '1rem' }}
                            disabled={loading}
                        >
                            {loading ? (
                                <div className="spinner-border spinner-border-sm text-white" role="status"></div>
                            ) : (
                                <>Sign In to Portal <ArrowRight size={18} /></>
                            )}
                        </button>
                    </form>

                    <div className="text-center mt-5 pt-3 border-top border-light">
                        <div className="d-flex align-items-center justify-content-center gap-2 mb-2">
                            <ShieldCheck size={14} className="text-success opacity-80" />
                            <span className="x-small fw-bold text-muted text-uppercase letter-spacing-1">End-to-End Encrypted</span>
                        </div>
                        <p className="x-small text-muted mb-0 lh-base opacity-50">
                            This is a restricted clinical network. Unauthorized access is strictly prohibited and logged.
                        </p>
                    </div>
                </div>
            </div>

            <style>{`
                .letter-spacing-1 { letter-spacing: 0.1em; }
                .backdrop-blur { backdrop-filter: blur(12px); }
                .hover-lift:hover { transform: translateY(-2px); box-shadow: 0 15px 30px -5px rgba(15, 23, 42, 0.3) !important; background: #1E293B !important; }
                .transition-all { transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1); }
                .bg-light { background-color: #F8FAFC !important; }
                input.premium-input:focus { border-color: transparent !important; box-shadow: 0 0 0 4px rgba(99, 102, 241, 0.15) !important; background: #ffffff !important; outline: none; }
                .uppercase { text-transform: uppercase; }
                .rounded-4 { border-radius: 1rem !important; }
            `}</style>
        </div>
    );
};

export default Login;
