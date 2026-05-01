import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import {
    Search, FileSpreadsheet, User, Calendar, Phone, Activity, X,
    FileText, AlertTriangle, Users, Droplet, Zap, Stethoscope,
    ShieldCheck, ChevronLeft, ChevronRight, Brain, Dna,
    TrendingUp, ClipboardList, Sparkles, ArrowRight,
    CheckSquare, Download, Heart, Trash2
} from 'lucide-react';
import { getPatients, exportCSV, deletePatient } from '../api';

/* ─── Helper: stage→ colour & label ─────────────────────────────────── */
const stageConfig = {
    'Non-Demented': { dot: '#10B981', pill: 'stage-green', icon: ShieldCheck },
    'Mild Demented': { dot: '#F59E0B', pill: 'stage-amber', icon: Activity },
    'Moderate Demented': { dot: '#EF4444', pill: 'stage-red', icon: AlertTriangle },
    'Severe Demented': { dot: '#7C3AED', pill: 'stage-purple', icon: Brain },
};
const getStage = (s) => {
    // Legacy support for MCI
    const stage = (s === 'Mild Cognitive Impairment' || s === 'MCI') ? 'Mild Demented' : s;
    return stageConfig[stage] || { dot: '#94A3B8', pill: 'stage-grey', icon: User };
};

const Patients = () => {
    const navigate = useNavigate();
    const [patients, setPatients] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [totalRecords, setTotalRecords] = useState(0);
    const [limit] = useState(10);
    const searchRef = useRef(null);
    const [deleteModal, setDeleteModal] = useState({ isOpen: false, patientId: null, patientName: '' });

    const fetchPatients = async () => {
        setLoading(true);
        try {
            const response = await getPatients(searchTerm, currentPage, limit);
            setPatients(response.data || []);
            setTotalPages(response.total_pages || 1);
            setTotalRecords(response.total || 0);
            setError(null);
        } catch (err) {
            setError(err.response?.data?.error || 'Unable to reach registry.');
            setPatients([]);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        const t = setTimeout(fetchPatients, 300);
        return () => clearTimeout(t);
    }, [searchTerm, currentPage]);

    useEffect(() => { setCurrentPage(1); }, [searchTerm]);

    const handleRowClick = (patientId) => {
        navigate(`/patients/${patientId}`);
    };

    const handleDeleteClick = (e, patient) => {
        e.stopPropagation();
        setDeleteModal({ isOpen: true, patientId: patient.id, patientName: patient.name });
    };

    const handleConfirmDelete = async () => {
        if (!deleteModal.patientId) return;
        try {
            await deletePatient(deleteModal.patientId);
            setDeleteModal({ isOpen: false, patientId: null, patientName: '' });
            fetchPatients();
        } catch (err) {
            console.error("Delete failed:", err);
            alert("Failed to delete patient record.");
        }
    };

    // Lock body scroll when modal is open to ensure stability
    useEffect(() => {
        if (deleteModal.isOpen) {
            document.body.style.overflow = 'hidden';
            document.body.style.paddingRight = '12px'; // Prevent layout shift on Windows
        } else {
            document.body.style.overflow = 'auto';
            document.body.style.paddingRight = '0px';
        }
        return () => {
            document.body.style.overflow = 'auto';
            document.body.style.paddingRight = '0px';
        };
    }, [deleteModal.isOpen]);

    /* ── summary counts ── */
    const stageCounts = patients.reduce((acc, p) => {
        acc[p.clinical_stage] = (acc[p.clinical_stage] || 0) + 1;
        return acc;
    }, {});

    return (
        <div className="pr-page">

            {/* ══ Ambient orbs ══ */}
            <div className="pr-orb pr-orb-1" />
            <div className="pr-orb pr-orb-2" />

            {/* ══ Page header ══ */}
            <div className="pr-header">
                <div>
                    <div className="pr-eyebrow">
                        <span className="pr-eyebrow-dot" />
                        PATIENT REGISTRY · v3.1
                    </div>
                    <h1 className="pr-title">Clinical Archive</h1>
                    <p className="pr-subtitle">
                        Secure diagnostic records &amp; AI assessment logs
                    </p>
                </div>
                <div className="pr-header-actions">
                    <button className="pr-export-btn" onClick={exportCSV}>
                        <FileSpreadsheet size={15} />
                        Export CSV
                    </button>
                </div>
            </div>

            {/* ══ Quick-stat pills ══ */}
            <div className="pr-stats-row">
                {[
                    { label: 'Total Records', value: totalRecords, color: '#6366F1', bg: 'rgba(99,102,241,0.08)', icon: ClipboardList },
                    { label: 'Non-Demented', value: stageCounts['Non-Demented'] || 0, color: '#10B981', bg: 'rgba(16,185,129,0.08)', icon: ShieldCheck },
                    { label: 'Mild Demented', value: (stageCounts['Mild Demented'] || 0) + (stageCounts['Mild Cognitive Impairment'] || 0), color: '#F59E0B', bg: 'rgba(245,158,11,0.08)', icon: Activity },
                    { label: 'Moderate', value: stageCounts['Moderate Demented'] || 0, color: '#EF4444', bg: 'rgba(239,68,68,0.08)', icon: AlertTriangle },
                    { label: 'Severe', value: stageCounts['Severe Demented'] || 0, color: '#7C3AED', bg: 'rgba(124,58,237,0.08)', icon: Brain },
                ].map((s, i) => (
                    <div key={i} className="pr-stat-pill" style={{ '--pill-clr': s.color, '--pill-bg': s.bg }}>
                        <div className="pr-stat-icon">
                            <s.icon size={14} />
                        </div>
                        <div>
                            <span className="pr-stat-val">{loading ? '—' : s.value}</span>
                            <span className="pr-stat-lbl">{s.label}</span>
                        </div>
                    </div>
                ))}
            </div>

            {/* ══ Search bar ══ */}
            <div className="pr-search-wrap">
                <div className="pr-search-box" ref={searchRef}>
                    <Search size={16} className="pr-search-icon" />
                    <input
                        type="text"
                        className="pr-search-input"
                        placeholder="Search by name, phone, or ID…"
                        value={searchTerm}
                        onChange={e => setSearchTerm(e.target.value)}
                    />
                    {searchTerm && (
                        <button className="pr-search-clear" onClick={() => setSearchTerm('')}>
                            <X size={14} />
                        </button>
                    )}
                </div>
                <div className="pr-search-right">
                    <span className="pr-record-count">
                        {loading ? '…' : `${totalRecords} records`}
                    </span>
                </div>
            </div>

            {/* ══ Main table card ══ */}
            <div className="pr-table-card">
                {loading ? (
                    <div className="pr-loader">
                        <div className="pr-spinner" />
                        <span>Synchronising registry…</span>
                    </div>
                ) : error ? (
                    <div className="pr-error">
                        <AlertTriangle size={32} />
                        <h4>Database Unreachable</h4>
                        <p>{error}</p>
                        <button className="pr-export-btn" onClick={() => window.location.reload()}>
                            Reconnect
                        </button>
                    </div>
                ) : patients.length === 0 ? (
                    <div className="pr-empty">
                        <Users size={48} />
                        <h4>No Records Found</h4>
                        <p>Try a different search term or run a new AI assessment.</p>
                    </div>
                ) : (
                    <table className="pr-table">
                        <colgroup>
                            <col style={{ width: '22%' }} />
                            <col style={{ width: '16%' }} />
                            <col style={{ width: '14%' }} />
                            <col style={{ width: '14%' }} />
                            <col style={{ width: '14%' }} />
                            <col style={{ width: '10%' }} />
                            <col style={{ width: '10%' }} />
                        </colgroup>
                        <thead>
                            <tr className="pr-table-header-row">
                                <th className="pr-col-patient">Patient</th>
                                <th className="pr-col-contact">Contact</th>
                                <th className="pr-col-age">Age / Sex</th>
                                <th className="pr-col-risk">Risk Index</th>
                                <th className="pr-col-stage">Stage</th>
                                <th className="pr-col-date">Date</th>
                                <th className="pr-col-actions" style={{ textAlign: 'center' }}>Purge</th>
                            </tr>
                        </thead>
                        <tbody>
                            {patients.map((p, idx) => {
                                const cfg = getStage(p.clinical_stage);
                                const SIcon = cfg.icon;
                                return (
                                    <tr
                                        key={p.id || idx}
                                        className="pr-table-row"
                                        onClick={() => handleRowClick(p.id)}
                                        style={{ '--row-clr': cfg.dot }}
                                    >
                                        <td className="pr-col-patient">
                                            <div className="pr-patient-cell">
                                                <div className="pr-avatar">
                                                    <User size={14} />
                                                </div>
                                                <div>
                                                    <div className="pr-name">{p.name}</div>
                                                    <div className="pr-pid">#{p.patient_id || p.id}</div>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="pr-col-contact pr-td-sub">{p.phone}</td>
                                        <td className="pr-col-age pr-td-sub">{p.age}y · {p.gender}</td>
                                        <td className="pr-col-risk">
                                            <div className="pr-risk-wrap">
                                                <div className="pr-risk-bar">
                                                    <div
                                                        className="pr-progress-done"
                                                        style={{ width: `${Math.min(parseFloat(p.risk_score) || 0, 100)}%`, background: cfg.dot }}
                                                    />
                                                </div>
                                                <span className="pr-risk-num" style={{ color: cfg.dot }}>
                                                    {parseFloat(p.risk_score || 0).toFixed(1)}
                                                </span>
                                            </div>
                                        </td>
                                        <td className="pr-col-stage">
                                            <span className={`pr-stage-badge ${cfg.pill}`}>
                                                <span className="pr-stage-dot" style={{ background: cfg.dot }} />
                                                {p.clinical_stage === 'Mild Cognitive Impairment' ? 'Mild Demented' : p.clinical_stage}
                                            </span>
                                        </td>
                                        <td className="pr-col-date">
                                            <span className="pr-date">
                                                {new Date(p.prediction_date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                                            </span>
                                        </td>
                                        <td className="pr-col-actions" style={{ textAlign: 'center' }}>
                                            <button 
                                                className="pr-delete-btn"
                                                onClick={(e) => handleDeleteClick(e, p)}
                                                title="Delete Patient Records"
                                            >
                                                <Trash2 size={15} />
                                            </button>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                )}
            </div>

            {deleteModal.isOpen && createPortal(
                <div className="pr-delete-overlay" onClick={() => setDeleteModal({ ...deleteModal, isOpen: false })}>
                    <div className="pr-delete-modal" onClick={e => e.stopPropagation()}>
                        <div className="pr-delete-icon-box">
                            <AlertTriangle size={24} color="#EF4444" />
                        </div>
                        <h3>Deep Purge Confirmation</h3>
                        <p>
                            Are you sure you want to permanently delete <strong>{deleteModal.patientName}</strong>? 
                            This will wipe all historical biomarkers and diagnostic records.
                        </p>
                        <div className="pr-delete-modal-actions">
                            <button className="pr-modal-cancel" onClick={() => setDeleteModal({ ...deleteModal, isOpen: false })}>
                                Cancel
                            </button>
                            <button className="pr-modal-confirm" onClick={handleConfirmDelete}>
                                Confirm Purge
                            </button>
                        </div>
                    </div>
                </div>, 
                document.body
            )}

            {!loading && totalPages > 1 && (
                <div className="pr-pagination">
                    <span className="pr-page-info">
                        Page <strong>{currentPage}</strong> of <strong>{totalPages}</strong>
                    </span>
                    <div className="pr-page-btns">
                        <button
                            className="pr-page-btn"
                            onClick={() => setCurrentPage(p => Math.max(p - 1, 1))}
                            disabled={currentPage === 1}
                        >
                            <ChevronLeft size={16} />
                        </button>
                        {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                            const page = i + 1;
                            return (
                                <button
                                    key={page}
                                    className={`pr-page-btn ${currentPage === page ? 'active' : ''}`}
                                    onClick={() => setCurrentPage(page)}
                                >
                                    {page}
                                </button>
                            );
                        })}
                        <button
                            className="pr-page-btn"
                            onClick={() => setCurrentPage(p => Math.min(p + 1, totalPages))}
                            disabled={currentPage === totalPages}
                        >
                            <ChevronRight size={16} />
                        </button>
                    </div>
                </div>
            )}

            {/* ══ All CSS ══ */}
            <style>{`
                @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@500;600;700;800;900&family=Inter:wght@400;500;600&display=swap');

                /* Page shell */
                .pr-page {
                    position: relative;
                    min-height: 100vh;
                    padding: 0 0 4rem;
                    font-family: 'Inter', sans-serif;
                    width: 100%;
                    max-width: 100%;
                    overflow-x: hidden;
                }

                /* Ambient orbs */
                .pr-orb {
                    position: fixed;
                    border-radius: 50%;
                    filter: blur(80px);
                    pointer-events: none;
                    z-index: 0;
                }
                .pr-orb-1 {
                    width: 500px; height: 500px;
                    background: radial-gradient(circle, rgba(99,102,241,0.07) 0%, transparent 70%);
                    top: -100px; right: -100px;
                }
                .pr-orb-2 {
                    width: 400px; height: 400px;
                    background: radial-gradient(circle, rgba(16,185,129,0.05) 0%, transparent 70%);
                    bottom: 100px; left: -80px;
                }

                /* Improved Delete Modal Styles */
                .pr-delete-overlay {
                    position: fixed; 
                    top: 0; left: 0; bottom: 0; right: 0;
                    width: 100vw; height: 100vh;
                    background: rgba(0, 0, 0, 0.45) !important; /* Slightly dim as requested */
                    backdrop-filter: blur(2px);
                    z-index: 99999999;
                    display: flex; 
                    align-items: flex-start; /* Still Top-aligned style */
                    justify-content: center;
                    padding-top: 3rem;
                    pointer-events: auto;
                }
                .pr-delete-modal {
                    background: white;
                    width: 440px;
                    padding: 2.25rem;
                    border-radius: 20px;
                    text-align: center;
                    box-shadow: 0 50px 100px rgba(0,0,0,0.3);
                    border: 1px solid #E2E8F0;
                    margin: 0 auto;
                    animation: prModalBornFast 0.25s cubic-bezier(0.16, 1, 0.3, 1);
                }
                @keyframes prModalBornFast {
                    from { transform: translateY(-40px); opacity: 0; }
                    to { transform: translateY(0); opacity: 1; }
                }
                .pr-delete-icon-box {
                    width: 56px; height: 56px;
                    background: #FEF2F2;
                    border-radius: 16px;
                    display: flex; align-items: center; justify-content: center;
                    margin: 0 auto 1.25rem;
                }
                .pr-delete-modal h3 {
                    font-family: 'Plus Jakarta Sans', sans-serif;
                    font-size: 1.25rem; font-weight: 800; color: #1E293B; margin-bottom: 0.75rem;
                }
                .pr-delete-modal p {
                    font-size: 0.875rem; color: #64748B; line-height: 1.6; margin-bottom: 1.75rem;
                }
                .pr-delete-modal-actions {
                    display: flex; gap: 0.75rem;
                }
                .pr-modal-cancel {
                    flex: 1; padding: 0.75rem; border-radius: 12px;
                    border: 1px solid #E2E8F0; background: white;
                    color: #64748B; font-weight: 700; font-size: 0.85rem;
                    cursor: pointer; transition: all 0.2s;
                }
                .pr-modal-cancel:hover { background: #F8FAFC; border-color: #CBD5E1; }
                .pr-modal-confirm {
                    flex: 1.2; padding: 0.75rem; border-radius: 12px;
                    border: none; background: #EF4444;
                    color: white; font-weight: 700; font-size: 0.85rem;
                    cursor: pointer; transition: all 0.2s;
                    box-shadow: 0 4px 12px rgba(239, 68, 68, 0.2);
                }
                .pr-modal-confirm:hover { background: #DC2626; transform: translateY(-1px); box-shadow: 0 6px 15px rgba(239, 68, 68, 0.3); }

                /* Page header */
                .pr-header {
                    position: relative; z-index: 1;
                    display: flex;
                    align-items: flex-end;
                    justify-content: space-between;
                    margin-bottom: 1.75rem;
                    flex-wrap: wrap;
                    gap: 1rem;
                }
                .pr-eyebrow {
                    display: inline-flex;
                    align-items: center;
                    gap: 0.4rem;
                    font-family: 'Inter', sans-serif;
                    font-size: 0.65rem;
                    font-weight: 700;
                    letter-spacing: 0.12em;
                    color: var(--pr-violet);
                    text-transform: uppercase;
                    margin-bottom: 0.4rem;
                }
                .pr-eyebrow-dot {
                    width: 6px; height: 6px;
                    border-radius: 50%;
                    background: var(--pr-violet);
                    display: inline-block;
                    animation: eyePulse 2s ease infinite;
                }
                @keyframes eyePulse {
                    0%,100% { opacity: 1; transform: scale(1); }
                    50%      { opacity: 0.5; transform: scale(0.7); }
                }
                .pr-title {
                    font-family: 'Plus Jakarta Sans', sans-serif;
                    font-size: 2.2rem;
                    font-weight: 900;
                    letter-spacing: -0.04em;
                    color: #0F172A;
                    margin: 0;
                    line-height: 1.1;
                }
                .pr-subtitle {
                    margin: 0.3rem 0 0;
                    font-size: 0.85rem;
                    color: #94A3B8;
                    font-weight: 500;
                }
                .pr-header-actions { display: flex; gap: 0.75rem; align-items: center; }
                .pr-export-btn {
                    display: inline-flex;
                    align-items: center;
                    gap: 0.5rem;
                    background: #0F172A;
                    color: #fff;
                    border: none;
                    border-radius: 10px;
                    padding: 0.65rem 1.25rem;
                    font-size: 0.8rem;
                    font-weight: 700;
                    font-family: 'Plus Jakarta Sans', sans-serif;
                    cursor: pointer;
                    letter-spacing: 0.02em;
                    transition: all 0.25s cubic-bezier(0.16,1,0.3,1);
                }
                .pr-search-btn {
                    padding: 0 1.5rem;
                    height: 52px;
                    border-radius: 14px;
                    background: var(--pr-violet);
                    color: white; border: none; font-weight: 700;
                    cursor: pointer; transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
                    display: flex; align-items: center; gap: 0.6rem;
                    box-shadow: 0 4px 12px rgba(139, 92, 246, 0.2);
                }
                .pr-search-btn:hover {
                    background: var(--pr-violet-dark);
                    transform: translateY(-2px);
                    box-shadow: 0 8px 20px rgba(139, 92, 246, 0.3);
                }
                .pr-export-btn:hover {
                    background: #1E293B;
                    transform: translateY(-2px);
                    box-shadow: 0 8px 20px rgba(15,23,42,0.2);
                }

                /* Stats pills */
                .pr-stats-row {
                    position: relative; z-index: 1;
                    display: flex;
                    gap: 0.75rem;
                    flex-wrap: wrap;
                    margin-bottom: 1.5rem;
                }
                .pr-stat-pill {
                    display: flex;
                    align-items: center;
                    gap: 0.65rem;
                    background: var(--pill-bg, rgba(99,102,241,0.07));
                    border: 1px solid rgba(0,0,0,0.06);
                    border-radius: 12px;
                    padding: 0.65rem 1rem;
                    flex: 1;
                    min-width: 120px;
                    transition: transform 0.3s ease, box-shadow 0.3s ease;
                }
                .pr-stat-pill:hover {
                    transform: translateY(-2px);
                    box-shadow: 0 6px 18px rgba(0,0,0,0.06);
                }
                .pr-stat-icon-wrapper {
                    width: 44px; height: 44px;
                    border-radius: 12px;
                    background: #F5F3FF;
                    display: flex; align-items: center; justify-content: center;
                    color: var(--pr-violet);
                }
                .pr-stat-val {
                    display: block;
                    font-family: 'Plus Jakarta Sans', sans-serif;
                    font-size: 1.15rem;
                    font-weight: 800;
                    color: #0F172A;
                    line-height: 1;
                }
                .pr-stat-lbl {
                    display: block;
                    font-size: 0.65rem;
                    font-weight: 600;
                    color: #94A3B8;
                    text-transform: uppercase;
                    letter-spacing: 0.06em;
                    margin-top: 0.1rem;
                }

                /* Search bar */
                .pr-search-wrap {
                    position: relative; z-index: 1;
                    display: flex;
                    align-items: center;
                    gap: 1rem;
                    margin-bottom: 1rem;
                }
                .pr-search-box {
                    flex: 1;
                    display: flex;
                    align-items: center;
                    gap: 0.75rem;
                    background: white;
                    border: 1.5px solid rgba(99,102,241,0.12);
                    border-radius: 14px;
                    padding: 0 1rem;
                    transition: border-color 0.25s, box-shadow 0.25s;
                    box-shadow: 0 2px 12px rgba(99,102,241,0.05);
                }
                .pr-search-box:focus-within {
                    border-color: #6366F1;
                    box-shadow: 0 0 0 4px rgba(99,102,241,0.1), 0 4px 16px rgba(99,102,241,0.08);
                }
                .pr-search-icon { color: #94A3B8; flex-shrink: 0; }
                .pr-search-input {
                    flex: 1;
                    border: none;
                    outline: none;
                    padding: 0.85rem 0;
                    font-size: 0.875rem;
                    font-family: 'Inter', sans-serif;
                    background: transparent;
                    color: #1E293B;
                }
                .pr-search-input::placeholder { color: #CBD5E1; }
                .pr-search-clear {
                    background: #F1F5F9; border: none; border-radius: 6px;
                    padding: 0.3rem; cursor: pointer; color: #64748B;
                    display: flex; align-items: center;
                    transition: background 0.2s;
                }
                .pr-search-clear:hover { background: #E2E8F0; }
                .pr-search-right {}
                .pr-record-count {
                    font-size: 0.75rem; font-weight: 700; color: #94A3B8;
                    white-space: nowrap;
                    font-family: 'Inter', sans-serif;
                    letter-spacing: 0.04em;
                    text-transform: uppercase;
                }

                /* Table card */
                .pr-table-card {
                    position: relative; z-index: 1;
                    background: white;
                    border: 1px solid rgba(99,102,241,0.08);
                    border-radius: 20px;
                    box-shadow: 0 1px 3px rgba(0,0,0,0.02), 0 12px 32px rgba(99,102,241,0.06);
                    overflow: hidden;
                    margin-bottom: 1rem;
                }
                /* ══ THE TABLE: GEOMETRY & ALIGNMENT ══ */
                .pr-table {
                    display: table !important;
                    width: 100% !important;
                    table-layout: fixed !important;
                    border-collapse: separate !important;
                    border-spacing: 0 !important;
                    margin: 0 !important;
                    border: none !important;
                    min-width: 900px; /* Prevent collapse on small screens */
                }
                .pr-table-card {
                    overflow-x: auto !important; /* Allow scroll if screen too small */
                }
                .pr-table thead { display: table-header-group !important; }
                .pr-table tbody { display: table-row-group !important; }
                .pr-table tr { display: table-row !important; }
                .pr-table th, .pr-table td {
                    display: table-cell !important;
                    text-align: left !important;
                    vertical-align: middle !important;
                    padding: 1.25rem 1rem !important;
                    border: none !important;
                    background: transparent !important;
                }

                /* Header Styling */
                .pr-table-header-row {
                    background: #F8FAFF !important;
                    border-bottom: 2px solid #EEF2FF !important;
                }
                .pr-table-header-row th {
                    font-family: 'Plus Jakarta Sans', sans-serif !important;
                    font-size: 0.7rem !important;
                    font-weight: 800 !important;
                    color: #64748B !important;
                    text-transform: uppercase !important;
                    letter-spacing: 0.1em !important;
                }

                /* Row Styling */
                .pr-table-row {
                    border-bottom: 1px solid rgba(0,0,0,0.03) !important;
                    cursor: pointer !important;
                    transition: all 0.2s ease !important;
                    background: white !important;
                }
                .pr-table-row:hover {
                    background: #F8FAFF !important;
                    transform: translateX(4px) !important;
                }

                /* Column Synchronization */
                .pr-col-patient { width: 25% !important; }
                .pr-col-contact { width: 18% !important; }
                .pr-col-age     { width: 15% !important; }
                .pr-col-risk    { width: 14% !important; }
                .pr-col-stage   { width: 14% !important; }
                .pr-col-date    { width: 10% !important; text-align: right !important; }
                .pr-col-actions { width: 10% !important; text-align: center !important; }

                /* Cell Alignment Alignment markers */
                .pr-table th:first-child, .pr-table td:first-child { padding-left: 2rem !important; }
                .pr-table th:last-child, .pr-table td:last-child { padding-right: 2rem !important; }

                /* Patient cell */
                .pr-patient-cell { display: flex; align-items: center; gap: 0.75rem; }
                .pr-avatar {
                    width: 34px; height: 34px;
                    border-radius: 10px;
                    background: linear-gradient(135deg, #EEF2FF, #E0E7FF);
                    color: #6366F1;
                    display: flex; align-items: center; justify-content: center;
                    flex-shrink: 0;
                    border: 1px solid rgba(99,102,241,0.15);
                }
                .pr-name {
                    font-weight: 700;
                    font-size: 0.85rem;
                    color: #1E293B;
                    font-family: 'Plus Jakarta Sans', sans-serif;
                }
                .pr-pid {
                    font-size: 0.68rem;
                    color: #94A3B8;
                    font-weight: 500;
                    margin-top: 0.1rem;
                    letter-spacing: 0.04em;
                }
                .pr-td-sub {
                    font-size: 0.78rem;
                    color: #64748B;
                    font-weight: 500;
                }

                /* Risk bar */
                .pr-risk-wrap {
                    display: flex; align-items: center; gap: 0.6rem;
                }
                .pr-risk-bar {
                    flex: 1;
                    max-width: 80px;
                    height: 6px;
                    border-radius: 10px;
                    background: #F1F5F9;
                    position: relative;
                    overflow: hidden;
                }
                .pr-progress-done {
                    height: 100%;
                    border-radius: 10px;
                    transition: width 1s cubic-bezier(0.16, 1, 0.3, 1);
                }
                .pr-risk-num {
                    font-size: 0.8rem;
                    font-weight: 800;
                    font-family: 'Plus Jakarta Sans', sans-serif;
                    min-width: 2.5rem;
                }

                /* Stage badge */
                .pr-stage-badge {
                    display: inline-flex;
                    align-items: center;
                    gap: 0.4rem;
                    padding: 0.28rem 0.7rem;
                    border-radius: 6px;
                    font-size: 0.68rem;
                    font-weight: 700;
                    font-family: 'Plus Jakarta Sans', sans-serif;
                    letter-spacing: 0.02em;
                    white-space: nowrap;
                }
                .pr-stage-dot {
                    width: 6px; height: 6px;
                    border-radius: 50%;
                    flex-shrink: 0;
                }
                .stage-green  { background: rgba(16,185,129,0.1);  color: #059669; }
                .stage-amber  { background: rgba(245,158,11,0.1);  color: #D97706; }
                .stage-red    { background: rgba(239,68,68,0.1);   color: #DC2626; }
                .stage-purple { background: rgba(124,58,237,0.1);  color: #6D28D9; }
                .stage-grey   { background: rgba(148,163,184,0.1); color: #64748B; }

                /* Date */
                .pr-date {
                    font-size: 0.72rem;
                    color: #94A3B8;
                    font-weight: 600;
                    letter-spacing: 0.02em;
                }

                .pr-delete-btn {
                    width: 34px;
                    height: 34px;
                    border-radius: 9px;
                    border: none;
                    background: transparent;
                    color: #94A3B8;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    cursor: pointer;
                    transition: all 0.2s;
                    margin: 0 auto;
                }
                .pr-delete-btn:hover {
                    background: #FEF2F2;
                    color: #EF4444;
                    transform: scale(1.1);
                    box-shadow: 0 4px 10px rgba(239, 68, 68, 0.1);
                }

                /* Loader / empty / error */
                .pr-loader {
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    justify-content: center;
                    gap: 1rem;
                    min-height: 240px;
                    color: #94A3B8;
                    font-size: 0.8rem;
                    font-weight: 600;
                }
                .pr-spinner {
                    width: 36px; height: 36px;
                    border: 3px solid rgba(99,102,241,0.15);
                    border-top-color: #6366F1;
                    border-radius: 50%;
                    animation: spin 0.7s linear infinite;
                }
                @keyframes spin { to { transform: rotate(360deg); } }
                .pr-empty, .pr-error {
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    justify-content: center;
                    gap: 0.75rem;
                    min-height: 240px;
                    color: #94A3B8;
                    text-align: center;
                    padding: 2rem;
                }
                .pr-empty h4, .pr-error h4 {
                    font-family: 'Plus Jakarta Sans', sans-serif;
                    font-size: 1rem; font-weight: 700; color: #1E293B; margin: 0;
                }
                .pr-empty p, .pr-error p {
                    font-size: 0.8rem; margin: 0; max-width: 300px; color: #94A3B8;
                }

                /* Pagination */
                .pr-pagination {
                    position: relative; z-index: 1;
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    padding: 0.5rem 0;
                    margin-bottom: 1rem;
                }
                .pr-page-info {
                    font-size: 0.75rem; color: #94A3B8; font-weight: 600;
                    letter-spacing: 0.04em;
                }
                .pr-page-btns { display: flex; gap: 0.4rem; }
                .pr-page-btn {
                    width: 34px; height: 34px;
                    border-radius: 9px;
                    border: 1.5px solid rgba(99,102,241,0.12);
                    background: white;
                    color: #64748B;
                    font-size: 0.78rem;
                    font-weight: 700;
                    cursor: pointer;
                    display: flex; align-items: center; justify-content: center;
                    transition: all 0.2s;
                    font-family: 'Plus Jakarta Sans', sans-serif;
                }
                .pr-page-btn:hover:not(:disabled) {
                    background: #EEF2FF; color: #6366F1;
                    border-color: rgba(99,102,241,0.3);
                }
                .pr-page-btn.active {
                    background: #6366F1; color: white;
                    border-color: #6366F1;
                    box-shadow: 0 4px 12px rgba(99,102,241,0.3);
                }
                .pr-page-btn:disabled { opacity: 0.3; cursor: not-allowed; }

                /* ══ MODAL: REFINED & BALANCED ══ */
                .pr-panel-backdrop {
                    position: fixed; inset: 0;
                    background: radial-gradient(circle at center, rgba(30, 27, 75, 0.7), rgba(0, 0, 0, 0.85));
                    backdrop-filter: blur(16px);
                    z-index: 1050;
                    animation: bdFadeIn 0.5s ease;
                }
                @keyframes bdFadeIn { from { opacity: 0; } to { opacity: 1; } }

                .pr-panel {
                    position: fixed;
                    top: 50%; left: 50%;
                    width: 820px; /* Slightly tighter width */
                    max-width: 90vw;
                    max-height: 88vh;
                    background: #FFFFFF;
                    z-index: 1055;
                    border-radius: 28px;
                    box-shadow: 0 40px 120px rgba(0,0,0,0.4);
                    transform: translate(-50%, -48%) scale(0.97);
                    opacity: 0;
                    visibility: hidden;
                    transition: all 0.5s cubic-bezier(0.19, 1, 0.22, 1);
                    display: flex;
                    flex-direction: column;
                    border: 1px solid rgba(255,255,255,0.3);
                    overflow: hidden;
                }
                .pr-panel.open { 
                    transform: translate(-50%, -50%) scale(1); 
                    opacity: 1; 
                    visibility: visible;
                }

                .pr-panel-inner {
                    flex: 1;
                    overflow-y: auto;
                    padding: 2.5rem 3rem; /* More balanced padding */
                    display: flex;
                    flex-direction: column;
                    gap: 0;
                }
                .pr-panel-inner::-webkit-scrollbar { width: 6px; }
                .pr-panel-inner::-webkit-scrollbar-thumb { background: rgba(99,102,241,0.1); border-radius: 10px; }

                .pr-panel-header {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    margin-bottom: 2rem;
                }
                .pr-panel-eyebrow {
                    display: flex; align-items: center; gap: 0.5rem;
                    font-size: 0.7rem; font-weight: 800;
                    letter-spacing: 0.12em; text-transform: uppercase;
                    color: var(--pr-violet);
                    font-family: 'Plus Jakarta Sans', sans-serif;
                    background: rgba(139, 92, 246, 0.08);
                    padding: 0.4rem 0.85rem;
                    border-radius: 100px;
                }
                .pr-panel-close {
                    width: 40px; height: 40px;
                    border-radius: 12px;
                    background: #F8FAFC;
                    border: 1px solid #F1F5F9;
                    cursor: pointer;
                    display: flex; align-items: center; justify-content: center;
                    color: #94A3B8;
                    transition: all 0.3s;
                }
                .pr-panel-close:hover { 
                    background: #FEF2F2; color: #EF4444; border-color: #FEE2E2;
                    transform: rotate(90deg);
                }

                /* Identity */
                .pr-panel-identity {
                    text-align: center;
                    display: flex; flex-direction: column; align-items: center;
                    margin-bottom: 2.5rem;
                }
                .pr-panel-avatar {
                    width: 72px; height: 72px;
                    border-radius: 22px;
                    background: linear-gradient(135deg, var(--pr-violet), var(--pr-violet-bright));
                    color: white;
                    display: flex; align-items: center; justify-content: center;
                    margin-bottom: 1.25rem;
                    box-shadow: 0 12px 24px rgba(139, 92, 246, 0.2);
                }
                .pr-panel-name {
                    font-family: 'Plus Jakarta Sans', sans-serif;
                    font-size: 1.75rem; font-weight: 800;
                    letter-spacing: -0.03em; color: #0F172A; margin: 0;
                    line-height: 1.2;
                }
                .pr-panel-meta {
                    display: flex; align-items: center; justify-content: center; gap: 0.6rem;
                    font-size: 0.95rem; color: #64748B; font-weight: 500;
                    margin-top: 0.5rem;
                }
                .pr-panel-pid {
                    font-size: 0.75rem; color: #CBD5E1;
                    font-weight: 700; letter-spacing: 0.05em;
                    text-transform: uppercase; margin-top: 0.4rem;
                }

                /* Hero Stats */
                .pr-panel-hero {
                    display: grid;
                    grid-template-columns: 1fr auto 1fr;
                    align-items: center;
                    gap: 2.5rem;
                    padding: 2rem;
                    background: #F8FAFF;
                    border: 1px solid #EEF2FF;
                    border-radius: 24px;
                    margin-bottom: 2.5rem;
                }
                .pr-panel-stage-hero { display: flex; align-items: center; gap: 1rem; }
                .pr-panel-stage-icon {
                    width: 48px; height: 48px;
                    border-radius: 14px;
                    background: white;
                    border: 1px solid #E0E7FF;
                    display: flex; align-items: center; justify-content: center;
                    color: var(--hero-clr, #6366F1);
                }
                .pr-panel-stage-label {
                    font-size: 0.65rem; text-transform: uppercase; letter-spacing: 0.1em;
                    color: #94A3B8; font-weight: 700;
                }
                .pr-panel-stage-name {
                    font-family: 'Plus Jakarta Sans', sans-serif;
                    font-size: 1.15rem; font-weight: 800; color: #0F172A;
                    margin-top: 0.2rem;
                }
                .pr-panel-ars-wrap {
                    display: flex;
                    flex-direction: column;
                    gap: 0.5rem;
                    padding-left: 2.5rem;
                    border-left: 1px dashed #D1D5DB;
                }
                .pr-panel-ars {
                    text-align: center;
                }
                .pr-panel-ars-val {
                    font-family: 'Plus Jakarta Sans', sans-serif;
                    font-size: 2.2rem; font-weight: 900;
                    color: var(--hero-clr, #6366F1);
                    line-height: 1;
                }
                .pr-panel-ars-lbl {
                    font-size: 0.65rem; font-weight: 700; letter-spacing: 0.1em;
                    text-transform: uppercase; color: #94A3B8; margin-top: 0.2rem;
                }
                .pr-panel-ars-bar-bg {
                    width: 140px;
                    height: 8px;
                    background: #E2E8F0;
                    border-radius: 10px;
                    overflow: hidden;
                }
                .pr-panel-ars-bar-fill {
                    height: 100%;
                    border-radius: 10px;
                    transition: width 1.5s cubic-bezier(0.19, 1, 0.22, 1);
                }

                /* Metrics */
                .pr-panel-section { margin-bottom: 2.5rem; }
                .pr-panel-section-title {
                    display: flex; align-items: center; gap: 0.5rem;
                    font-size: 0.7rem; font-weight: 800; text-transform: uppercase;
                    letter-spacing: 0.1em; color: #94A3B8;
                    margin-bottom: 1.25rem;
                    font-family: 'Plus Jakarta Sans', sans-serif;
                }
                .pr-bio-grid {
                    display: grid;
                    grid-template-columns: repeat(4, 1fr);
                    gap: 1rem;
                }
                .pr-bio-card {
                    background: #FFFFFF;
                    border: 1px solid #F1F5F9;
                    border-radius: 16px;
                    padding: 1.25rem 1.5rem;
                    text-align: center;
                    box-shadow: 0 2px 4px rgba(0,0,0,0.02);
                }
                .pr-bio-lbl {
                    font-size: 0.65rem; font-weight: 800; text-transform: uppercase;
                    letter-spacing: 0.08em; color: #94A3B8;
                }
                .pr-bio-val {
                    font-family: 'Plus Jakarta Sans', sans-serif;
                    font-size: 1.25rem; font-weight: 800; color: #0F172A;
                    margin-top: 0.4rem;
                }
                .pr-bio-unit {
                    font-size: 0.7rem; color: #CBD5E1; font-weight: 600;
                    margin-top: 0.15rem; display: block;
                }

                .pr-narrative {
                    font-size: 0.95rem; color: #475569; line-height: 1.7;
                    font-style: italic; margin: 0;
                    background: #F9FBFF; padding: 2rem;
                    border-radius: 20px;
                    border-left: 5px solid #C7D2FE;
                }

                .pr-recs { display: grid; grid-template-columns: 1fr 1fr; gap: 1.25rem; }
                .pr-rec-item {
                    display: flex; align-items: flex-start; gap: 0.85rem;
                    font-size: 0.85rem; color: #475569; line-height: 1.5;
                    background: #F8FAFC; padding: 1rem; border-radius: 14px;
                }
                .pr-rec-arrow { color: #818CF8; margin-top: 0.15rem; }

                .pr-panel-actions {
                    padding: 1.5rem 3rem;
                    background: #F8FAFC;
                    border-top: 1px solid #F1F5F9;
                    display: flex; gap: 1.25rem;
                }
                .pr-action-primary {
                    flex: 1; height: 52px;
                    border-radius: 14px; font-size: 0.95rem; font-weight: 800;
                    background: linear-gradient(135deg, var(--pr-violet), var(--pr-violet-dark));
                    border: none; color: white; cursor: pointer;
                    display: flex; align-items: center; justify-content: center; gap: 0.5rem;
                    box-shadow: 0 8px 16px rgba(139, 92, 246, 0.2);
                }
                .pr-action-ghost {
                    height: 52px; padding: 0 2rem; border-radius: 14px;
                    font-size: 0.9rem; font-weight: 700;
                    background: #E2E8F0; color: #475569; border: none; cursor: pointer;
                }

                /* ══ RESPONSIVE BREAKPOINTS ══ */
                @media (max-width: 768px) {
                    .pr-panel {
                        width: 95vw;
                        max-height: 95vh;
                        border-radius: 20px;
                    }
                    .pr-panel-inner {
                        padding: 1.5rem;
                    }
                    .pr-panel-hero {
                        grid-template-columns: 1fr;
                        gap: 1.5rem;
                        padding: 1.5rem;
                        text-align: center;
                    }
                    .pr-panel-stage-hero {
                        flex-direction: column;
                        gap: 0.75rem;
                    }
                    .pr-panel-ars {
                        padding-left: 0;
                        padding-top: 1.5rem;
                        border-left: none;
                        border-top: 1px dashed #D1D5DB;
                    }
                    .pr-bio-grid {
                        grid-template-columns: 1fr 1fr;
                        gap: 0.75rem;
                    }
                    .pr-recs {
                        grid-template-columns: 1fr;
                    }
                    .pr-panel-actions {
                        padding: 1.25rem 1.5rem;
                        flex-direction: column;
                        gap: 0.75rem;
                    }
                    .pr-action-ghost {
                        order: 2;
                        width: 100%;
                        height: 48px;
                        font-size: 0.85rem;
                    }
                    .pr-action-primary {
                        order: 1;
                        width: 100%;
                        height: 48px;
                        font-size: 0.85rem;
                        padding: 0 1rem;
                    }
                    .pr-panel-name {
                        font-size: 1.4rem;
                    }
                }

                @media (max-width: 480px) {
                    .pr-bio-grid {
                        grid-template-columns: 1fr;
                    }
                    .pr-panel-inner {
                        padding: 1.25rem;
                    }
                }
            `}</style>
        </div>
    );
};

export default Patients;
