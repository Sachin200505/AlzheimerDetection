import React, { useState } from 'react';
import Sidebar from './Sidebar';
import { Menu, X, BrainCircuit } from 'lucide-react';

const Layout = ({ children, user, onLogout, onUserUpdate }) => {
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);

    const toggleSidebar = () => setIsSidebarOpen(!isSidebarOpen);

    return (
        <div className="d-flex flex-column flex-md-row" style={{ background: 'var(--pr-bg-gradient)', minHeight: '100vh', position: 'relative' }}>
            {/* Ultra-Refined Mobile Header - Fixed at top */}
            <div className="d-md-none border-bottom border-light px-3 py-2 d-flex justify-content-between align-items-center shadow-sm fixed-top" style={{ zIndex: 1040, background: 'var(--pr-bg-gradient)' }}>
                <div className="d-flex align-items-center gap-2">
                    <div className="p-1 px-2 rounded-2 shadow-sm" style={{ background: 'var(--pr-violet)' }}>
                        <BrainCircuit size={18} className="text-white" />
                    </div>
                    <span className="small-premium fw-bold text-dark m-0">AlzDetect</span>
                </div>
                <button
                    className="btn btn-light p-2 border-0 rounded-3 shadow-none"
                    onClick={toggleSidebar}
                    aria-label="Toggle Navigation"
                >
                    {isSidebarOpen ? <X size={20} className="text-muted" /> : <Menu size={20} className="text-muted" />}
                </button>
            </div>

            {/* Sidebar with mobile overlay capability */}
            <div className={`sidebar-wrapper border-end border-light ${isSidebarOpen ? 'show' : ''}`} style={{ background: 'linear-gradient(180deg, #F5F3FF 0%, #EDE9FE 100%)' }}>
                <Sidebar
                    user={user}
                    onLogout={onLogout}
                    closeSidebar={() => setIsSidebarOpen(false)}
                />
            </div>

            {/* Mobile Overlay with Softer Blur */}
            {isSidebarOpen && (
                <div
                    className="sidebar-overlay d-md-none"
                    onClick={toggleSidebar}
                    style={{
                        position: 'fixed',
                        inset: 0,
                        background: 'rgba(15, 23, 42, 0.3)',
                        backdropFilter: 'blur(5px)',
                        zIndex: 1030
                    }}
                />
            )}

            <main className="flex-grow-1 p-3 p-md-5 main-content animate-fade-in-up" style={{ overflowY: 'auto', maxHeight: '100vh', overflowX: 'hidden', width: '100%' }}>
                <div className="container-fluid max-width-xl mx-auto">
                    {children}
                </div>
            </main>

            <style>{`
                .sidebar-wrapper {
                    transition: transform 0.45s cubic-bezier(0.16, 1, 0.3, 1);
                    z-index: 1050;
                }
                
                .max-width-xl {
                    max-width: 1300px;
                }

                @media (max-width: 767.98px) {
                    .sidebar-wrapper {
                        position: fixed;
                        top: 0;
                        left: 0;
                        bottom: 0;
                        transform: translateX(-100%);
                        box-shadow: 20px 0 60px rgba(0,0,0,0.05);
                    }
                    .sidebar-wrapper.show {
                        transform: translateX(0);
                    }
                    .main-content {
                        max-height: none !important;
                        height: auto !important;
                        padding-top: 5rem !important; /* Increased for fixed navbar */
                        overflow-x: hidden !important;
                        width: 100vw; /* Lock to viewport */
                    }
                }
                
                .border-light { border-color: #F1F5F9 !important; }
            `}</style>
        </div>
    );
};

export default Layout;
