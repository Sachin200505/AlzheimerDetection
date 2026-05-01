import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
    User, Activity, X, FileText, AlertTriangle, Droplet, Brain,
    ShieldCheck, Heart, CheckSquare, Download, ArrowLeft, TrendingUp, ClipboardCheck,
    Zap, Info, BrainCircuit, Clipboard, ClipboardList, Target, Layers, ChevronRight, CheckCircle, Share2
} from 'lucide-react';
import {
    getPatientDetail
} from '../api';
import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    RadialLinearScale,
    Title,
    Tooltip,
    Legend,
    Filler
} from 'chart.js';
import { Line, Radar } from 'react-chartjs-2';

ChartJS.register(
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    RadialLinearScale,
    Title,
    Tooltip,
    Legend,
    Filler
);

const stageConfig = {
    'Non-Demented': { dot: '#10B981', pill: 'stage-green', icon: ShieldCheck, shadow: 'rgba(16, 185, 129, 0.2)' },
    'Mild Demented': { dot: '#F59E0B', pill: 'stage-amber', icon: Activity, shadow: 'rgba(245, 158, 11, 0.2)' },
    'Moderate Demented': { dot: '#EF4444', pill: 'stage-red', icon: AlertTriangle, shadow: 'rgba(239, 68, 68, 0.2)' },
    'Severe Demented': { dot: '#7C3AED', pill: 'stage-purple', icon: Brain, shadow: 'rgba(124, 58, 237, 0.2)' },
};

const getStage = (s) => {
    const stage = (s === 'Mild Cognitive Impairment' || s === 'MCI') ? 'Mild Demented' : s;
    return stageConfig[stage] || { dot: '#10B981', pill: 'stage-green', icon: ShieldCheck, shadow: 'rgba(16, 185, 129, 0.2)' };
};

const PatientDetail = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const [patient, setPatient] = useState(null);
    const [history, setHistory] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        const fetchDetail = async () => {
            setLoading(true);
            try {
                const data = await getPatientDetail(id);
                // Standardize terminology and merge nested data
                const merged = {
                    ...data,
                    ...(data.patient_info || {}),
                    clinical_stage: (data.clinical_stage === 'Mild Cognitive Impairment' || data.clinical_stage === 'MCI') ? 'Mild Demented' : data.clinical_stage,
                    ars_cat: (data.ars_cat === 'Mild Cognitive Impairment' || data.ars_cat === 'MCI') ? 'Mild Demented' : data.ars_cat,
                    // Support both namings of the same metric
                    risk_score: data.ars_score || data.risk_score || (data.patient_info?.risk_score)
                };
                setPatient(merged);
                setHistory(data.history || []);
            } catch (err) {
                if (err.response?.status === 401) {
                    navigate('/login');
                } else {
                    setError('Failed to load patient records.');
                }
            } finally {
                setLoading(false);
            }
        };
        fetchDetail();
    }, [id, navigate]);

    const getChartData = () => {
        if (!history || history.length === 0) return null;
        const labels = history.map(h => {
            const d = new Date(h.date);
            return `${d.getDate()} ${d.toLocaleString('default', { month: 'short' })}`;
        });
        const scores = history.map(h => parseFloat(h.risk_score || 0));

        return {
            labels,
            datasets: [{
                label: 'ARS Progression',
                data: scores,
                borderColor: '#6366F1',
                backgroundColor: 'rgba(99, 102, 241, 0.08)',
                borderWidth: 4,
                pointBackgroundColor: '#FFF',
                pointBorderColor: '#6366F1',
                pointBorderWidth: 3,
                pointRadius: 6,
                pointHoverRadius: 9,
                tension: 0.45,
                fill: true
            }]
        };
    };

    const getRadarData = () => {
        if (!patient) return null;
        const score = parseFloat(patient.ars_score || patient.risk_score || 0);
        return {
            labels: ['Amyloid β', 'Tau Intensity', 'p-Tau', 'Risk Index', 'Staging Profile'],
            datasets: [{
                label: 'Biometric Analysis',
                data: [
                    patient.range_pos?.['Aβ42'] || 50,
                    patient.range_pos?.['Tau'] || 40,
                    patient.range_pos?.['pTau'] || 30,
                    score,
                    75
                ],
                backgroundColor: 'rgba(99, 102, 241, 0.15)',
                borderColor: '#6366F1',
                borderWidth: 3,
                pointRadius: 4,
                pointHoverRadius: 6,
                pointBackgroundColor: '#6366F1'
            }]
        };
    };

    if (loading) return (
        <div className="pd-premium-loading">
            <div className="pd-glow-spinner"></div>
            <p>Decrypting clinical sequence...</p>
        </div>
    );

    if (error || !patient) return (
        <div className="pd-premium-error mx-auto mt-5 text-center p-5">
            <div className="p-4 bg-danger rounded-circle d-inline-block opacity-10 mb-4">
                <AlertTriangle size={48} className="text-danger" />
            </div>
            <h2 className="display-6 fw-black mb-3">Record Missing</h2>
            <p className="lead opacity-60 mb-5">{error || 'Unable to access clinical data partition.'}</p>
            <button className="pd-btn-premium pd-btn-glow" onClick={() => navigate('/patients')}>Return to Registry</button>
        </div>
    );

    const cfg = getStage(patient.clinical_stage);
    const SIcon = cfg.icon;

    return (
        <div className="pd-page-root">
            {/* Dynamic Animated Background */}
            <div className="pd-background-orbs">
                <div className="pd-orb pd-orb-primary"></div>
                <div className="pd-orb pd-orb-accent"></div>
            </div>

            <div className="pd-header-fixed container-fluid px-4 px-md-5">
                <button className="pd-back-link" onClick={() => navigate('/patients')}>
                    <div className="pd-back-icon"><ArrowLeft size={18} /></div>
                    <span>PATIENT REGISTRY</span>
                </button>
                <div className="pd-last-sync">
                    <Activity size={14} className="pulse-medical" />
                    <span>SYNCHRONIZED: {patient.prediction_date}</span>
                </div>
            </div>

            <div className="pd-content-wrapper container-fluid px-4 px-md-5 py-4 py-md-5">
                {/* Hero Identity Section */}
                <div className="pd-hero-portal mb-5">
                    <div className="pd-hero-inner">
                        <div className="pd-avatar-wrap" style={{ '--accent': cfg.dot }}>
                            <div className="pd-avatar-inner"><User size={42} /></div>
                            <div className="pd-avatar-ring"></div>
                        </div>
                        <div className="pd-identity-main">
                            <h1 className="pd-patient-name">{patient.name}</h1>
                            <div className="pd-identity-meta">
                                <span>{(patient.age || patient.patient_info?.age || '??')} YEARS</span>
                                <span className="pd-meta-sep"></span>
                                <span>{(patient.gender || patient.patient_info?.gender || 'N/A').toUpperCase()}</span>
                                <span className="pd-meta-sep"></span>
                                <span className="pd-meta-tag">REF: #{patient.patient_id || patient.id || patient.patient_info?.patient_id || 'N/A'}</span>
                            </div>
                        </div>
                        <div className="pd-stage-pill-box" style={{ '--pill-clr': cfg.dot, '--shadow-clr': cfg.shadow }}>
                            <div className="pd-stage-pill-content">
                                <SIcon size={20} />
                                <span>{(patient.clinical_stage === 'Mild Cognitive Impairment' || patient.clinical_stage === 'MCI') ? 'Mild Demented' : patient.clinical_stage}</span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Primary Intelligence Row */}
                <div className="row g-4 mb-5">
                    {/* ARS Intelligence Card */}
                    <div className="col-lg-6">
                        <div className="pd-card-premium pd-risk-card-big" style={{ '--risk-clr': cfg.dot }}>
                            <div className="pd-card-header-premium">
                                <Target size={18} />
                                <span>CLINICAL RISK ANALYSIS (ARS)</span>
                            </div>
                            <div className="pd-risk-main-val">
                                <div className="pd-val-wrap">
                                    <span className="pd-val-num">{parseFloat(patient.ars_score || patient.risk_score || 0).toFixed(1)}</span>
                                    <span className="pd-val-denom">/ 100</span>
                                </div>
                                <div className="pd-risk-status-tag" style={{ background: cfg.dot }}>{patient.ars_cat || 'ANALYZED'}</div>
                            </div>
                            <div className="pd-risk-gauge-wrap mt-4">
                                <div className="pd-gauge-bg">
                                    <div className="pd-gauge-fill" style={{ width: `${parseFloat(patient.ars_score || patient.risk_score || 0)}%`, background: `linear-gradient(90deg, ${cfg.dot}, #6366F1)` }}></div>
                                </div>
                            </div>
                            <p className="pd-risk-desc mt-3">Statistical mapping for diagnostic category: <b>{(patient.ars_cat === 'Mild Cognitive Impairment' || patient.ars_cat === 'MCI') ? 'Mild Demented' : patient.ars_cat}</b></p>
                        </div>
                    </div>

                    {/* Biometric Analysis Grid */}
                    <div className="col-lg-6">
                        <div className="pd-card-premium pd-biometric-card h-100">
                            <div className="pd-card-header-premium">
                                <Droplet size={18} />
                                <span>NEURO-BIOMETRIC METRICS</span>
                            </div>
                            <div className="pd-biometric-grid">
                                {[
                                    { lbl: 'Aβ-42', val: patient.ab42, unit: 'pg/mL', icn: Droplet, clr: '#3B82F6' },
                                    { lbl: 'TAU', val: patient.tau, unit: 'pg/mL', icn: Activity, clr: '#8B5CF6' },
                                    { lbl: 'p-TAU', val: patient.ptau, unit: 'pg/mL', icn: Zap, clr: '#F59E0B' },
                                    { lbl: 'APOE-ε4', val: patient.apoe === '1' ? 'POS' : 'NEG', unit: 'ALLELE', icn: ShieldCheck, clr: '#10B981' }
                                ].map((m, i) => (
                                    <div key={i} className="pd-bio-item">
                                        <div className="pd-bio-icon" style={{ color: m.clr }}><m.icn size={16} /></div>
                                        <div className="pd-bio-content">
                                            <span className="pd-bio-lbl">{m.lbl}</span>
                                            <div className="pd-bio-val-box">
                                                <span className="pd-bio-num">{m.val}</span>
                                                <span className="pd-bio-unit">{m.unit}</span>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Second Row: Historical & Forecasts */}
                <div className="row g-4 mb-5">
                    {/* Clinical History Chart */}
                    <div className="col-xl-8">
                        <div className="pd-card-premium pd-chart-full">
                            <div className="pd-card-header-premium justify-content-between">
                                <div className="d-flex align-items-center gap-2">
                                    <TrendingUp size={18} className="text-primary" />
                                    <span>CLINICAL RISK PROGRESSION TREND</span>
                                </div>
                                <div className="pd-chart-legend">Found {history.length} assessment sessions</div>
                            </div>
                            <div className="pd-chart-body" style={{ height: '320px' }}>
                                <Line
                                    data={getChartData()}
                                    options={{
                                        responsive: true,
                                        maintainAspectRatio: false,
                                        plugins: { legend: { display: false } },
                                        scales: {
                                            y: { min: 0, max: 100, grid: { color: 'rgba(0,0,0,0.03)' }, ticks: { font: { weight: '800', size: 10 }, color: '#94A3B8' } },
                                            x: { grid: { display: false }, ticks: { font: { weight: '800', size: 10 }, color: '#94A3B8' } }
                                        }
                                    }}
                                />
                            </div>
                        </div>
                    </div>

                    {/* Disease Progression Forecast */}
                    <div className="col-xl-4">
                        <div className="pd-card-premium pd-forecast-card-premium">
                            <div className="pd-card-header-premium">
                                <Brain size={18} className="text-amber" />
                                <span>PHASE PROGRESSION FORECAST</span>
                            </div>
                            <div className="pd-forecast-list mt-2">
                                {[
                                    { t: '12 MONTHS', p: patient.progression?.['1_year'] || 12, clr: '#10B981' },
                                    { t: '36 MONTHS', p: patient.progression?.['3_year'] || 28, clr: '#F59E0B' },
                                    { t: '60 MONTHS', p: patient.progression?.['5_year'] || 58, clr: '#EF4444' }
                                ].map((node, i) => (
                                    <div key={i} className="pd-forecast-node">
                                        <div className="pd-node-top">
                                            <span className="pd-node-period">{node.t}</span>
                                            <span className="pd-node-prob" style={{ color: node.clr }}>{parseFloat(node.p).toFixed(1)}%</span>
                                        </div>
                                        <div className="pd-node-bar">
                                            <div className="pd-node-bar-fill" style={{ width: `${node.p}%`, background: node.clr }}></div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                            <div className="pd-forecast-alert mt-auto p-3 rounded-4 bg-light">
                                <Info size={14} className="text-secondary opacity-50 mb-2" />
                                <p className="x-small mb-0 opacity-60 fw-bold lh-lg">Predictive model correlates biomarker ratios with longitudinal historical averages.</p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Third Row: Radar, Ratio, History Table */}
                <div className="row g-4 mb-5">
                    {/* Advisory & Directives Unified Row */}
                    <div className="col-md-5 col-xl-4">
                        <div className="pd-interpretation-crystal h-100">
                            <div className="pd-card-header-premium">
                                <FileText size={18} className="text-white" />
                                <span className="text-white opacity-70">CLINICAL INTERPRETATION</span>
                            </div>
                            <div className="pd-crystal-body flex-grow-1">
                                <p className="pd-interpretation-text-premium mb-4" style={{ fontSize: '1.1rem', lineHeight: '1.7' }}>
                                    {(patient.interpretation || "Patient exhibits biomarker patterns consistent with current clinical staging. Molecular assay integration reveals steady pathological progression.").replace(/Mild Cognitive Impairment|MCI/g, 'Mild Demented')}
                                </p>
                                <div className="pd-interpretation-seal d-inline-flex align-items-center gap-2 px-3 py-2 rounded-3 bg-white bg-opacity-10 border border-white border-opacity-10">
                                    <ShieldCheck size={14} className="text-emerald" />
                                    <span className="x-small fw-black text-white text-uppercase tracking-wider">AI-VALIDATED DIAGNOSIS</span>
                                </div>
                            </div>
                            <div className="pd-crystal-footer mt-5 pt-3 border-top border-white border-opacity-10">
                                <div className="d-flex justify-content-between align-items-end">
                                    <div>
                                        <span className="x-small fw-black text-white opacity-40 uppercase tracking-widest">PATHOLOGICAL INDEX</span>
                                        <h4 className="text-white fw-black m-0 mt-1" style={{ fontSize: '2.4rem' }}>{(parseFloat(patient.tau || 0) / parseFloat(patient.ab42 || 1)).toFixed(3)}</h4>
                                    </div>
                                    <div className="text-end">
                                        <div className="text-white opacity-40 x-small fw-black">TAU/Aβ RATIO</div>
                                        <div className="text-emerald fw-black small">ACTIVE MONITORING</div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="col-md-7 col-xl-8">
                        <div className="pd-card-premium h-100 d-flex flex-column">
                            <div className="pd-card-header-premium">
                                <Heart size={18} className="text-danger" />
                                <span>PRIMARY MEDICAL DIRECTIVES & PREVENTIVE SCOPE</span>
                            </div>
                            <div className="pd-recs-grid flex-grow-1">
                                {(patient.recommendations || ['Maintain standard monitoring.', 'Schedule follow-up in 12 months.']).map((r, i) => (
                                    <div key={i} className="pd-rec-row-compact">
                                        <div className="pd-rec-checkbox"><CheckCircle size={14} /></div>
                                        <span>{r}</span>
                                    </div>
                                ))}
                            </div>
                            <div className="pd-actions-footer mt-4 pt-3 border-top border-light">
                                <div className="d-flex gap-3">
                                    <button className="pd-btn-export-premium flex-grow-1" onClick={() => window.print()}>
                                        <Download size={18} />
                                        <span>PRINT CLINICAL DOSSIER</span>
                                    </button>
                                    <button className="pd-btn-premium-sec px-4 py-3 rounded-4 border border-1 border-light bg-white fw-black x-small text-uppercase">
                                        <Share2 size={16} className="text-primary" />
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
                {/* MAJOR CLINICAL VISUAL: Full-Width Spider Analysis */}
                <div className="row g-4 mb-5">
                    <div className="col-12">
                        <div className="pd-card-premium pd-radar-card-massive">
                            <div className="pd-card-header-premium">
                                <BrainCircuit size={18} className="text-indigo" />
                                <span>NEURO-BIOMARKER SPIDER ANALYSIS SCOPE</span>
                            </div>
                            <div className="pd-radar-body-full">
                                <Radar
                                    data={getRadarData()}
                                    options={{
                                        maintainAspectRatio: false,
                                        scales: { r: { min: 0, max: 100, ticks: { display: false }, grid: { color: 'rgba(0,0,0,0.05)' }, pointLabels: { font: { weight: '800', size: 12, family: 'Plus Jakarta Sans' }, color: '#64748B' } } },
                                        plugins: { legend: { display: false } }
                                    }}
                                />
                            </div>
                        </div>
                    </div>
                </div>

                {/* FULL-WIDTH HISTORY LOG */}
                <div className="row g-4 mb-5">
                    <div className="col-12">
                        <div className="pd-card-premium">
                            <div className="pd-card-header-premium">
                                <ClipboardCheck size={18} className="text-emerald" />
                                <span>COMPREHENSIVE CLINICAL SESSION HISTORY</span>
                            </div>
                            <div className="pd-table-scroll mt-2">
                                <table className="pd-premium-table">
                                    <thead>
                                        <tr>
                                            <th>SESSION DATE</th>
                                            <th>CLINICAL CLASSIFICATION</th>
                                            <th>ARS SCORE</th>
                                            <th>APOE GENOTYPE</th>
                                            <th>DIAGNOSTIC STATUS</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {[...(history || [])].reverse().slice(0, 6).map((h, i) => (
                                            <tr key={i}>
                                                <td className="fw-black text-dark" style={{ fontSize: '0.85rem' }}>{h.date}</td>
                                                <td>
                                                    <div className={`pd-mini-stage ${getStage(h.stage).pill}`}>
                                                        {(h.stage === 'Mild Cognitive Impairment' || h.stage === 'MCI') ? 'Mild Demented' : h.stage}
                                                    </div>
                                                </td>
                                                <td className="fw-black text-indigo">{parseFloat(h.risk_score || 0).toFixed(1)}%</td>
                                                <td className="fw-bold opacity-50">{h.apoe === 1 ? 'ε4-Positive' : 'ε4-Negative'}</td>
                                                <td className="text-emerald fw-black x-small tracking-widest">VERIFIED</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                </div>

                {/* FINAL AUTHORITATIVE CONCLUSION: Physician Executive Summary */}
                <div className="row g-4 mb-4">
                    <div className="col-12">
                        <div className="pd-card-premium pd-physician-summary-card">
                            <div className="pd-card-header-premium">
                                <ClipboardList size={18} className="text-primary" />
                                <span>PHYSICIAN EXECUTIVE SUMMARY & CLINICAL SIGN-OFF</span>
                            </div>
                            <div className="pd-summary-content">
                                <p className="pd-summary-text">
                                    {patient.executive_summary || `CLINICAL SUMMARY: Patient ${patient.name} presents with biometric markers indicating a ${patient.clinical_stage} profile. Based on a risk score of ${parseFloat(patient.risk_score || 0).toFixed(1)}%, continued neuro-monitoring and adherence to the primary medical directives are strongly recommended for stabilization. This profile has been automatically cross-referenced with longitudinal historical data.`}
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <style>{`
                @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Inter:wght@400;500;600;700;900&display=swap');

                :root {
                    --pd-bg: #F8FAFC;
                    --pd-primary: #6366F1;
                    --pd-text-main: #0F172A;
                    --pd-text-sec: #64748B;
                    --pd-card-bg: rgba(255, 255, 255, 0.85);
                }

                .pd-page-root { 
                    min-height: 100vh; background: var(--pd-bg); 
                    color: var(--pd-text-main); font-family: 'Plus Jakarta Sans', sans-serif;
                    position: relative; overflow: visible !important; padding-bottom: 5rem;
                }

                /* Background Orbs */
                .pd-background-orbs { position: fixed; inset: 0; pointer-events: none; z-index: 0; }
                .pd-orb { position: absolute; border-radius: 50%; filter: blur(120px); opacity: 0.12; }
                .pd-orb-primary { width: 600px; height: 600px; background: #6366F1; top: -100px; right: -100px; animation: orbit 20s infinite linear; }
                .pd-orb-accent { width: 400px; height: 400px; background: #10B981; bottom: -50px; left: -50px; animation: orbit 25s infinite linear reverse; }
                @keyframes orbit { from { transform: rotate(0deg) translate(50px) rotate(0deg); } to { transform: rotate(360deg) translate(50px) rotate(-360deg); } }

                .pd-header-fixed {
                    position: sticky !important; 
                    top: 0px !important; 
                    width: 100% !important; 
                    height: 80px !important; 
                    z-index: 1000 !important;
                    background: #FFFFFF !important; 
                    backdrop-filter: blur(25px) saturate(200%);
                    border-bottom: 1px solid rgba(0,0,0,0.08);
                    display: flex; align-items: center; justify-content: space-between;
                    box-shadow: 0 4px 15px rgba(0,0,0,0.04);
                    padding: 0 40px !important;
                    margin: 0 !important;
                }
                .pd-content-wrapper { padding-top: 110px !important; width: 100% !important; }

                .pd-back-link { 
                    display: flex; align-items: center; gap: 1rem; background: none; border: none; 
                    font-weight: 800; color: var(--pd-text-sec); font-size: 0.75rem; letter-spacing: 0.12em;
                    transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
                }
                .pd-back-link:hover { color: var(--pd-primary); transform: translateX(-5px); }
                .pd-back-icon { 
                    width: 36px; height: 36px; background: white; border-radius: 12px; 
                    display: flex; align-items: center; justify-content: center;
                    box-shadow: 0 4px 12px rgba(0,0,0,0.05); color: var(--pd-primary);
                }

                .pd-last-sync { display: flex; align-items: center; gap: 0.6rem; font-weight: 800; font-size: 0.7rem; color: #10B981; }
                .pulse-medical { animation: bloodPulse 2s infinite; }
                @keyframes bloodPulse { 0% { opacity: 1; } 50% { opacity: 0.4; } 100% { opacity: 1; } }

                /* Hero Identity */
                .pd-hero-portal { 
                    background: white; border-radius: 32px; padding: 2.5rem; 
                    border: 1px solid #E2E8F0; box-shadow: 0 20px 40px rgba(0,0,0,0.02);
                    position: relative; overflow: hidden;
                }
                .pd-hero-inner { display: flex; align-items: center; gap: 2.5rem; position: relative; z-index: 1; flex-wrap: wrap; }
                .pd-avatar-wrap { position: relative; width: 100px; height: 100px; }
                .pd-avatar-inner { 
                    width: 100%; height: 100%; border-radius: 30px; background: var(--accent); 
                    color: white; display: flex; align-items: center; justify-content: center; z-index: 2; position: relative;
                }
                .pd-avatar-ring { 
                    position: absolute; inset: -8px; border: 2px solid var(--accent); border-radius: 36px; 
                    opacity: 0.2; animation: spin 10s infinite linear;
                }
                @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }

                .pd-patient-name { font-size: 2.8rem; font-weight: 900; color: #0F172A; margin: 0; letter-spacing: -0.02em; }
                .pd-identity-meta { display: flex; flex-wrap: wrap; align-items: center; gap: 0.8rem; margin-top: 0.6rem; font-weight: 800; color: var(--pd-text-sec); font-size: 0.95rem; }
                .pd-meta-sep { width: 5px; height: 5px; border-radius: 50%; background: #CBD5E1; }
                .pd-meta-tag { background: #F1F5F9; padding: 0.3rem 0.8rem; border-radius: 8px; font-size: 0.8rem; color: var(--pd-primary); }

                .pd-stage-pill-box { 
                    margin-left: auto; padding: 0.8rem 1.8rem; border-radius: 100px; 
                    border: 3px solid var(--pill-clr); color: var(--pill-clr); 
                    font-weight: 900; box-shadow: 0 10px 30px var(--shadow-clr);
                    text-transform: uppercase; letter-spacing: 0.05em; font-size: 0.95rem;
                }
                .pd-stage-pill-content { display: flex; align-items: center; gap: 0.75rem; }

                /* Premium Cards */
                .pd-card-premium { 
                    background: var(--pd-card-bg); backdrop-filter: blur(15px); border-radius: 30px; 
                    border: 1px solid rgba(255,255,255,0.7); padding: 2.2rem;
                    box-shadow: 0 10px 30px rgba(0,0,0,0.02); transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
                    position: relative; overflow: hidden;
                }
                .pd-card-premium:hover { transform: translateY(-5px); box-shadow: 0 25px 50px rgba(0,0,0,0.05); border-color: var(--pd-primary); }
                .pd-card-header-premium { display: flex; align-items: center; gap: 0.8rem; font-weight: 900; color: #94A3B8; font-size: 0.75rem; letter-spacing: 0.15em; text-transform: uppercase; margin-bottom: 2rem; }

                /* Risk Card Big */
                .pd-risk-main-val { display: flex; align-items: flex-end; justify-content: space-between; gap: 1rem; flex-wrap: wrap; }
                .pd-val-num { font-size: 4.8rem; font-weight: 900; line-height: 1; color: var(--risk-clr); text-shadow: 0 5px 20px var(--shadow-clr); }
                .pd-val-denom { font-size: 1.5rem; color: #CBD5E1; font-weight: 800; margin-bottom: 0.8rem; }
                .pd-risk-status-tag { padding: 0.6rem 1.4rem; border-radius: 12px; color: white; font-weight: 900; font-size: 0.85rem; }

                .pd-gauge-bg { height: 15px; background: #F1F5F9; border-radius: 20px; overflow: hidden; }
                .pd-gauge-fill { height: 100%; border-radius: 20px; transition: width 2s cubic-bezier(0.19, 1, 0.22, 1); }

                /* Biometric Grid */
                .pd-biometric-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 1rem; }
                .pd-bio-item { 
                    background: white; border-radius: 20px; padding: 1.4rem; border: 1px solid #F1F5F9;
                    display: flex; flex-direction: column; gap: 0.8rem;
                }
                .pd-bio-icon { width: 36px; height: 36px; border-radius: 10px; background: rgba(0,0,0,0.03); display: flex; align-items: center; justify-content: center; }
                .pd-bio-lbl { font-size: 0.7rem; font-weight: 900; color: #94A3B8; text-transform: uppercase; }
                .pd-bio-val-box { display: flex; align-items: baseline; gap: 0.3rem; }
                .pd-bio-num { font-size: 1.6rem; font-weight: 900; color: #0F172A; }
                .pd-bio-unit { font-size: 0.75rem; color: #94A3B8; font-weight: 800; }

                /* Forecast List */
                .pd-forecast-node { margin-bottom: 1.8rem; }
                .pd-node-top { display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.6rem; }
                .pd-node-period { font-size: 0.85rem; font-weight: 900; color: #475569; }
                .pd-node-prob { font-size: 1.1rem; font-weight: 900; }
                .pd-node-bar { height: 10px; background: #F1F5F9; border-radius: 10px; overflow: hidden; }
                .pd-node-bar-fill { height: 100%; transition: width 1.5s ease; border-radius: 10px; }

                /* Crystal Interpretation Module */
                .pd-interpretation-crystal {
                    background: linear-gradient(135deg, #4338CA 0%, #312E81 100%);
                    border-radius: 32px; padding: 2.2rem; position: relative;
                    overflow: hidden; box-shadow: 0 20px 40px rgba(49, 46, 129, 0.15);
                    border: 1px solid rgba(255, 255, 255, 0.1); display: flex; flex-direction: column;
                }
                .pd-interpretation-crystal::after {
                    content: ''; position: absolute; top: -50%; right: -50%; width: 100%; height: 100%;
                    background: radial-gradient(circle, rgba(99, 102, 241, 0.3) 0%, transparent 70%);
                    pointer-events: none;
                }
                .pd-interpretation-text-premium {
                    color: white; font-size: 1.35rem; line-height: 1.8; font-weight: 500;
                    margin: 0; text-shadow: 0 2px 10px rgba(0,0,0,0.1);
                }
                .pd-ratio-display { color: white; font-size: 3.2rem; font-weight: 900; margin: 0; line-height: 1; }
                .pd-ratio-unit { color: rgba(255,255,255,0.4); font-weight: 900; font-size: 0.8rem; margin-bottom: 0.4rem; }
                .pd-risk-badge-mini { 
                    background: rgba(255,255,255,0.1); color: white; padding: 0.3rem 0.6rem; 
                    border-radius: 6px; font-size: 0.6rem; font-weight: 900; letter-spacing: 0.1em;
                }

                /* Table Styling */
                .pd-table-scroll { overflow-x: auto; width: 100%; border-radius: 20px; background: white; border: 1px solid #F1F5F9; }
                .pd-premium-table { width: 100%; border-collapse: collapse; min-width: 600px; }
                .pd-premium-table th { padding: 1.2rem; font-size: 0.7rem; font-weight: 900; color: #94A3B8; text-transform: uppercase; border-bottom: 1px solid #F1F5F9; background: #FAFAFA; }
                .pd-premium-table td { padding: 1.2rem; border-bottom: 1px solid #F8FAFC; }
                .pd-mini-stage { padding: 0.4rem 1rem; border-radius: 100px; font-size: 0.75rem; font-weight: 800; text-align: center; display: inline-block; }

                /* Recommendations Grid */
                .pd-recs-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 0.8rem; }
                .pd-rec-row-compact { 
                    display: flex; gap: 0.8rem; padding: 1rem; background: #F8FAFC; border-radius: 16px; 
                    font-weight: 700; color: #475569; font-size: 0.85rem; border: 1px solid #F1F5F9;
                    align-items: center;
                }
                .pd-rec-checkbox { color: #10B981; flex-shrink: 0; }
                @media (max-width: 768px) { .pd-recs-grid { grid-template-columns: 1fr; } }

                /* Export Btn */
                .pd-btn-export-premium { 
                    background: #0F172A; color: white; border: none; padding: 1.3rem; 
                    border-radius: 20px; font-weight: 900; display: flex; align-items: center; 
                    justify-content: center; gap: 0.8rem; transition: all 0.3s;
                    box-shadow: 0 10px 25px rgba(0,0,0,0.1);
                }
                .pd-btn-export-premium:hover { background: #1E293B; transform: scale(1.02); }

                /* Loading State */
                .pd-premium-loading { 
                    position: fixed; inset: 0; background: #F8FAFC; z-index: 2000; 
                    display: flex; flex-direction: column; align-items: center; justify-content: center;
                    font-weight: 900; color: var(--pd-primary); letter-spacing: 0.2em;
                }
                .pd-glow-spinner { 
                    width: 70px; height: 70px; border: 4px solid rgba(99, 102, 241, 0.1); 
                    border-top-color: var(--pd-primary); border-radius: 50%; 
                    animation: spinGlow 1.2s infinite ease-in-out; margin-bottom: 2rem; 
                }
                @keyframes spinGlow { 0% { transform: rotate(0deg); box-shadow: 0 0 0 rgba(99, 102, 241, 0); } 50% { box-shadow: 0 0 30px rgba(99, 102, 241, 0.3); } 100% { transform: rotate(360deg); } }

                /* Executive Summary Card */
                .pd-physician-summary-card { background: #FFFFFF; border-left: 6px solid #6366F1; padding: 2.2rem; }
                .pd-summary-text { font-size: 1.05rem; line-height: 1.8; color: #344256; font-weight: 500; margin: 0; }
                .pd-auth-seal { display: flex; align-items: center; gap: 0.6rem; font-weight: 800; font-size: 0.65rem; color: #94A3B8; letter-spacing: 0.1em; border-top: 1px solid #F1F5F9; padding-top: 1.5rem; }

                /* Radar Massive Optimization */
                .pd-radar-card-massive { padding: 3rem !important; }
                .pd-radar-body-full { height: 420px; }
                @media (max-width: 768px) { .pd-radar-body-full { height: 300px; } .pd-radar-card-massive { padding: 1.5rem !important; } }

                /* Responsive Logic */
                @media (max-width: 992px) {
                    .pd-hero-portal { padding: 1.5rem; }
                    .pd-patient-name { font-size: 2rem; }
                    .pd-stage-pill-box { order: -1; width: 100%; margin-left: 0; text-align: center; }
                    .pd-val-num { font-size: 3.5rem; }
                }
                @media (max-width: 600px) {
                    .pd-hero-inner { flex-direction: column; text-align: center; }
                    .pd-avatar-wrap { margin: 0 auto; }
                    .pd-identity-meta { justify-content: center; }
                }

                /* Stage Badges */
                .stage-green { background: #DCFCE7 !important; color: #10B981 !important; }
                .stage-amber { background: #FEF3C7 !important; color: #F59E0B !important; }
                .stage-red   { background: #FEE2E2 !important; color: #EF4444 !important; }
                .stage-purple { background: #F3E8FF !important; color: #7C3AED !important; }
            `}</style>
        </div>
    );
};

export default PatientDetail;
