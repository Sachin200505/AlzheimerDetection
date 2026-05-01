import React from 'react';
import { NavLink } from 'react-router-dom';
import {
    LayoutDashboard,
    Stethoscope,
    Users,
    LogOut,
    BrainCircuit
} from 'lucide-react';

const Sidebar = ({ user, onLogout, closeSidebar }) => {
    const handleNavClick = () => {
        if (window.innerWidth < 768 && closeSidebar) {
            closeSidebar();
        }
    };

    return (
        <div className="sidebar-premium h-100 d-flex flex-column py-4 px-3" style={{ width: '260px' }}>
            {/* Logo area */}
            <div className="d-flex align-items-center mb-5 px-2">
                <div className="p-2 rounded-3 me-3" style={{ background: 'var(--pr-violet)' }}>
                    <BrainCircuit size={24} className="text-white" />
                </div>
                <div>
                    <h5 className="mb-0 fw-bold h4-premium" style={{ color: '#1E293B', fontSize: '1.1rem' }}>AlzDetect</h5>
                </div>
            </div>

            {/* Navigation links */}
            <div className="nav flex-column mb-auto gap-1">
                <NavLink 
                    to="/dashboard" 
                    onClick={handleNavClick}
                    className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
                >
                    <LayoutDashboard size={18} />
                    <span>Dashboard</span>
                </NavLink>
                
                <NavLink 
                    to="/predict" 
                    onClick={handleNavClick}
                    className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
                >
                    <Stethoscope size={18} />
                    <span>AI Assessment</span>
                </NavLink>
                
                <NavLink 
                    to="/patients" 
                    onClick={handleNavClick}
                    className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
                >
                    <Users size={18} />
                    <span>Patient Registry</span>
                </NavLink>
            </div>

            {/* User section */}
            <div className="mt-auto pt-4 border-top border-light">
                <NavLink 
                    to="/settings" 
                    onClick={handleNavClick}
                    className={({ isActive }) => `p-3 mb-3 d-flex align-items-center rounded-4 transition-all text-decoration-none ${isActive ? 'bg-premium-info' : 'hover-bg-light'}`}
                    style={{ border: '1px solid #f1f5f9' }}
                >
                    <div className="avatar me-3 rounded-circle d-flex align-items-center justify-content-center text-white fw-bold shadow-sm" 
                         style={{ 
                             width: '38px', 
                             height: '38px', 
                             background: 'linear-gradient(135deg, var(--pr-violet), var(--pr-violet-bright))',
                             fontSize: '0.9rem'
                         }}>
                        {user?.name?.[0] || 'P'}
                    </div>
                    <div className="overflow-hidden">
                        <div className="small-premium fw-bold text-dark text-truncate" style={{ fontSize: '0.85rem' }}>{user?.name || 'Physician'}</div>
                        <div className="x-small text-muted font-weight-700 text-uppercase opacity-50" style={{ fontSize: '0.6rem' }}>{user?.role || 'Staff'}</div>
                    </div>
                </NavLink>
                <button onClick={onLogout} className="premium-btn w-100 premium-btn-secondary py-2" style={{ fontSize: '0.85rem' }}>
                    <LogOut size={14} /> Close Session
                </button>
            </div>
            
            <style>{`
                .letter-spacing-1 { letter-spacing: 0.1em; }
                .hover-bg-light:hover { background: #F8FAFC !important; }
                .uppercase { text-transform: uppercase; }
            `}</style>
        </div>
    );
};

export default Sidebar;
