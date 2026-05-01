import React, { useState, useEffect } from 'react';
import { Doughnut, Bar } from 'react-chartjs-2';
import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    BarElement,
    PointElement,
    LineElement,
    ArcElement,
    Title,
    Tooltip,
    Legend,
} from 'chart.js';

ChartJS.register(
    CategoryScale,
    LinearScale,
    BarElement,
    PointElement,
    LineElement,
    ArcElement,
    Title,
    Tooltip,
    Legend
);
import {
    Users,
    AlertTriangle,
    ShieldCheck,
    Activity,
    TrendingUp,
    Droplet,
    Zap,
    ArrowRight,
    User,
    Calendar,
    Phone,
    X,
    Filter,
    LayoutGrid,
    CheckCircle2
} from 'lucide-react';
import { getDashboardStats, getPatients, getPatientDetail } from '../api';
import { Link } from 'react-router-dom';

const Dashboard = () => {
    const [stats, setStats] = useState(null);
    const [recentPatients, setRecentPatients] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [selectedPatient, setSelectedPatient] = useState(null);
    const [detailLoading, setDetailLoading] = useState(false);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const [statsData, patientsData] = await Promise.all([
                    getDashboardStats(),
                    getPatients('')
                ]);
                setStats(statsData);
                const patientsList = patientsData.data || patientsData;
                setRecentPatients(patientsList.slice(0, 3));
                setError(null);
            } catch (err) {
                console.error("Error fetching dashboard data", err);
                setError(err.response?.data?.error || "System is currently unable to reach the database.");
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, []);

    const handleRowClick = async (patientId) => {
        setDetailLoading(true);
        try {
            const data = await getPatientDetail(patientId);
            setSelectedPatient(data);
        } catch (err) {
            alert("Error fetching patient details");
        } finally {
            setDetailLoading(false);
        }
    };

    if (loading) return (
        <div className="d-flex flex-column align-items-center justify-content-center" style={{ minHeight: '60vh' }}>
            <div className="spinner-border text-primary" style={{ width: '2.5rem', height: '2.5rem', borderWidth: '0.2rem' }} role="status"></div>
            <p className="mt-4 small-premium text-muted fw-bold">Synchronizing clinical data...</p>
        </div>
    );

    if (error) return (
        <div className="container py-5">
            <div className="premium-card text-center p-5 animate-fade-in-up">
                <div className="p-4 bg-premium-danger rounded-circle mx-auto mb-4" style={{ width: '70px', height: '70px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <AlertTriangle size={32} />
                </div>
                <h2 className="h2-premium mb-2">Cloud Synch Error</h2>
                <p className="small-premium text-muted mb-4">{error}</p>
                <button onClick={() => window.location.reload()} className="premium-btn premium-btn-primary px-4">
                    Re-establish Connection
                </button>
            </div>
        </div>
    );

    const stageChartData = {
        labels: Object.keys(stats?.stage_dist || {}),
        datasets: [{
            data: Object.values(stats?.stage_dist || {}),
            backgroundColor: ['#10B981', '#8B5CF6', '#F59E0B', '#EF4444'],
            borderWidth: 0,
            cutout: '84%',
            borderRadius: 5
        }]
    };

    const ageChartData = {
        labels: Object.keys(stats?.age_dist || {}),
        datasets: [{
            label: 'Patients',
            data: Object.values(stats?.age_dist || {}),
            backgroundColor: 'rgba(139, 92, 246, 0.4)',
            hoverBackgroundColor: '#8B5CF6',
            borderRadius: 8,
            barThickness: 28,
            borderWidth: 1,
            borderColor: 'rgba(139, 92, 246, 0.1)'
        }]
    };

    const genderChartData = {
        labels: Object.keys(stats?.gender_dist || {}),
        datasets: [{
            data: Object.values(stats?.gender_dist || {}),
            backgroundColor: ['#8B5CF6', '#F59E0B'],
            borderWidth: 0,
            cutout: '82%',
            borderRadius: 10
        }]
    };

    const chartOptions = {
        maintainAspectRatio: false,
        plugins: {
            legend: { display: false },
            tooltip: {
                backgroundColor: '#1E293B',
                titleFont: { family: 'Plus Jakarta Sans', size: 12 },
                bodyFont: { family: 'Inter', size: 12 },
                padding: 12,
                cornerRadius: 8,
                displayColors: false
            }
        },
        scales: {
            y: {
                grid: { color: '#F1F5F9', drawBorder: false },
                ticks: { color: '#94A3B8', font: { family: 'Inter', size: 11, weight: '500' } }
            },
            x: {
                grid: { display: false },
                ticks: { color: '#64748B', font: { family: 'Inter', size: 11, weight: '600' } }
            }
        }
    };

    return (
        <div className="dashboard-content animate-fade-in-up">
            <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-end gap-3 mb-5">
                <div>
                    <h1 className="h1-premium mb-1">Health Analytics</h1>
                    <p className="body-premium text-muted">A comprehensive overview of Alzheimer's clinical distributions</p>
                </div>
                <div className="d-flex gap-2">
                    <Link to="/predict" className="premium-btn premium-btn-primary text-decoration-none">
                        <Zap size={16} /> New Assessment
                    </Link>
                </div>
            </div>

            {/* Micro Stats Row */}
            <div className="row g-4 mb-5">
                {[
                    { label: 'Total Registry', value: stats?.total_patients, icon: Users, type: 'info' },
                    { label: 'High Risk', value: stats?.high_risk, icon: AlertTriangle, type: 'danger' },
                    { label: 'Moderate', value: stats?.moderate_risk, icon: Activity, type: 'warning' },
                    { label: 'Healthy/Low', value: stats?.low_risk, icon: ShieldCheck, type: 'success' },
                    { label: 'Model Accuracy', value: '96.96%', icon: Zap, type: 'primary' }
                ].map((item, i) => {
                    const isAccuracy = item.label === 'Model Accuracy';
                    return (
                        <div key={i} className="col-sm-6 col-md-4 col-xl">
                            <div className={`premium-card p-4 h-100 ${isAccuracy ? 'accuracy-card-medical' : 'lavender-card-static'}`}>
                                <div className="d-flex align-items-center gap-3">
                                    <div className={`p-2 rounded-3 bg-medical-glow shadow-sm border`}>
                                        <item.icon size={20} className={isAccuracy ? 'text-emerald-mass pulse-medical' : `text-${item.type}`} />
                                    </div>
                                    <div className="flex-grow-1">
                                        <div className="d-flex align-items-center justify-content-between">
                                            <span className="small-premium fw-black text-uppercase opacity-60 text-muted" style={{ whiteSpace: 'nowrap', fontSize: '0.65rem', letterSpacing: '0.05em' }}>{item.label}</span>
                                            {isAccuracy && (
                                                <div className="crazy-round-badge">
                                                    <CheckCircle2 size={14} strokeWidth={3} />
                                                </div>
                                            )}
                                        </div>
                                        <h3 className={`h2-premium m-0 ${isAccuracy ? 'mt-1 text-emerald-mass glow-green-text' : 'mt-3 text-dark'}`}
                                            style={!isAccuracy ? { fontSize: '2.8rem', paddingLeft: '0.4rem', fontWeight: '900' } : { paddingLeft: '0.4rem', fontSize: '2.5rem', fontWeight: '900' }}
                                        >
                                            {item.value}
                                        </h3>
                                        {isAccuracy && <div className="accuracy-label-sub mt-3">Clinical Predictive Precision</div>}
                                    </div>
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>

            {stats?.total_patients === 0 ? (
                <div className="premium-card lavender-card-static text-center p-5 mb-5 opacity-75">
                    <LayoutGrid size={48} className="text-muted opacity-20 mb-3" />
                    <h3 className="h3-premium text-muted">No diagnostic records available</h3>
                    <p className="body-premium text-muted mb-4 max-w-400 mx-auto">Please input new patient data to generate cluster-wide demographic insights.</p>
                    <Link to="/predict" className="premium-btn premium-btn-primary text-decoration-none px-4">Launch AI Engine</Link>
                </div>
            ) : (
                <>
                    <div className="row g-4 mb-5">
                        <div className="col-xl-4">
                            <div className="premium-card lavender-card-static h-100">
                                <div className="d-flex justify-content-between align-items-center mb-4">
                                    <h4 className="h3-premium m-0">Risk Distribution</h4>
                                    <TrendingUp size={16} className="text-muted" />
                                </div>
                                <div className="position-relative d-flex justify-content-center py-3">
                                    <div style={{ height: '210px', width: '210px' }}>
                                        <Doughnut data={stageChartData} options={{ plugins: { legend: { display: false } } }} />
                                    </div>
                                    <div className="position-absolute translate-middle top-50 start-50 text-center">
                                        <h2 className="h2-premium m-0" style={{ fontSize: '1.8rem' }}>{stats?.total_patients}</h2>
                                        <span className="x-small fw-bold text-muted opacity-50">SAMPLES</span>
                                    </div>
                                </div>
                                <div className="mt-4 pt-2">
                                    {Object.keys(stats?.stage_dist || {}).map((stage, i) => (
                                        <div key={stage} className="d-flex justify-content-between align-items-center mb-2 p-2 rounded-3 hover-bg-light transition-all">
                                            <div className="d-flex align-items-center gap-2">
                                                <div className="rounded-circle" style={{ width: '8px', height: '8px', background: stageChartData.datasets[0].backgroundColor[i] }}></div>
                                                <span className="small-premium fw-semibold text-secondary">{stage}</span>
                                            </div>
                                            <span className="small-premium fw-bold text-dark">{stats.stage_dist[stage]}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>

                        <div className="col-xl-8">
                            <div className="premium-card lavender-card-static h-100">
                                <div className="d-flex justify-content-between align-items-center mb-5">
                                    <h4 className="h3-premium m-0">Age Vulnerability Index</h4>
                                    <span className="small-premium text-muted fw-medium">By Demographic Bracket</span>
                                </div>
                                <div style={{ height: '360px' }}>
                                    <Bar data={ageChartData} options={chartOptions} />
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="row g-4">
                        <div className="col-xl-7">
                            <div className="premium-card lavender-card-static h-100">
                                <div className="d-flex justify-content-between align-items-center mb-5">
                                    <div>
                                        <h4 className="h3-premium m-0">Biomarker Baseline</h4>
                                        <span className="x-small fw-bold text-muted text-uppercase">Population Averages</span>
                                    </div>
                                    <Link to="/patients" className="premium-btn premium-btn-secondary py-1 px-3" style={{ fontSize: '0.75rem' }}>Full Records</Link>
                                </div>
                                <div className="row g-3 mb-5">
                                    {[
                                        { label: 'Aβ42', value: stats?.avg_biomarkers?.ab42, icon: Droplet, type: 'info', unit: 'pg/mL' },
                                        { label: 'Tau', value: stats?.avg_biomarkers?.tau, icon: Zap, type: 'warning', unit: 'pg/mL' },
                                        { label: 'pTau', value: stats?.avg_biomarkers?.ptau, icon: Activity, type: 'danger', unit: 'pg/mL' }
                                    ].map((bio, i) => (
                                        <div key={i} className="col-md-4">
                                            <div className="p-3 rounded-4 border border-light bg-light opacity-80 shadow-sm">
                                                <div className="d-flex align-items-center gap-2 mb-2">
                                                    <bio.icon size={14} className={`text-${bio.type}`} />
                                                    <span className="x-small fw-bold text-muted text-uppercase">{bio.label}</span>
                                                </div>
                                                <h3 className="h3-premium m-0 text-dark">{bio.value}</h3>
                                                <span className="x-small text-muted opacity-60 fw-bold">{bio.unit}</span>
                                            </div>
                                        </div>
                                    ))}
                                </div>

                                <h4 className="h3-premium mb-4">Live Assessment Activity</h4>
                                <div className="table-responsive">
                                    <table className="premium-table">
                                        <thead>
                                            <tr>
                                                <th>Patient identity</th>
                                                <th>ARI Score</th>
                                                <th>Clinical Status</th>
                                                <th className="text-end">Timestamp</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {recentPatients.map(p => (
                                                <tr key={p.id} onClick={() => handleRowClick(p.id)} style={{ cursor: 'pointer' }}>
                                                    <td className="py-3 fw-bold small-premium text-dark">{p.name}</td>
                                                    <td className="py-3 small-premium fw-bold text-primary">{p.risk_score}%</td>
                                                    <td className="py-3">
                                                        <span className={`premium-badge ${p.clinical_stage.includes('Dementia') ? 'bg-premium-danger' : 'bg-premium-success'}`}>
                                                            {p.clinical_stage}
                                                        </span>
                                                    </td>
                                                    <td className="py-3 text-end small-premium text-muted opacity-60 fw-bold">
                                                        {new Date(p.prediction_date).toLocaleDateString()}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </div>

                        <div className="col-xl-5">
                            <div className="premium-card lavender-card-static h-100">
                                <h4 className="h3-premium mb-4">Demographic Risk Ratio</h4>
                                <div className="d-flex flex-column align-items-center">
                                    <div style={{ height: '240px', width: '240px' }}>
                                        <Doughnut data={genderChartData} options={{ plugins: { legend: { position: 'bottom', labels: { boxWidth: 10, padding: 20, font: { family: 'Plus Jakarta Sans', weight: '700', size: 11 } } } } }} />
                                    </div>
                                    <div className="mt-4 p-4 rounded-4 bg-light border-0 w-100">
                                        <p className="small-premium text-muted mb-0 italic lh-lg">
                                            "Our predictive model registers <strong>{stats?.gender_dist?.Female > stats?.gender_dist?.Male ? 'higher pathological accumulation' : 'increased clinical vulnerability'}</strong> in {stats?.gender_dist?.Female > stats?.gender_dist?.Male ? 'female' : 'male'} subjects within this data partition."
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </>
            )}

            {/* Refined Detail Modal */}
            {selectedPatient && (
                <div className="modal-overlay d-flex align-items-center justify-content-center p-3" style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.5)', zIndex: 1060, backdropFilter: 'blur(8px)' }}>
                    <div className="premium-card animate-fade-in-up w-100 p-0 overflow-hidden" style={{ maxWidth: '850px', maxHeight: '90vh', overflowY: 'auto' }}>
                        <div className="p-4 d-flex justify-content-between align-items-center border-bottom bg-white sticky-top shadow-sm z-3">
                            <div>
                                <h3 className="h3-premium m-0">Clinical Synopsis</h3>
                                <span className="x-small fw-bold text-muted opacity-50">RECORD NO: {selectedPatient.patient_info.patient_id}</span>
                            </div>
                            <button onClick={() => setSelectedPatient(null)} className="btn btn-light rounded-circle shadow-sm border-0"><X size={20} /></button>
                        </div>
                        <div className="p-4 p-md-5">
                            <div className="row g-5">
                                <div className="col-md-5">
                                    <div className="p-4 rounded-4 bg-light h-100 border border-white">
                                        <div className="d-flex align-items-center mb-5 gap-3">
                                            <div className="p-3 bg-white rounded-circle shadow-sm border border-light"><User size={24} className="text-primary" /></div>
                                            <div>
                                                <h4 className="h3-premium m-0">{selectedPatient.patient_info.name}</h4>
                                                <span className="x-small fw-bold text-muted">VERIFIED PROFILE</span>
                                            </div>
                                        </div>
                                        <div className="d-flex flex-column gap-3">
                                            <div className="d-flex align-items-center gap-3"><Phone size={16} className="text-muted opacity-40" /> <span className="small-premium fw-bold">{selectedPatient.patient_info.phone}</span></div>
                                            <div className="d-flex align-items-center gap-3"><Calendar size={16} className="text-muted opacity-40" /> <span className="small-premium fw-bold">{selectedPatient.patient_info.age}y / {selectedPatient.patient_info.gender}</span></div>
                                            <div className="d-flex align-items-center gap-3"><Activity size={16} className="text-muted opacity-40" /> <span className="small-premium fw-bold">{selectedPatient.patient_info.prediction_date}</span></div>
                                        </div>
                                    </div>
                                </div>
                                <div className="col-md-7">
                                    <div className="row g-3">
                                        <div className="col-6">
                                            <div className="p-3 rounded-4 border border-light text-center">
                                                <span className="x-small text-muted fw-bold d-block mb-1">STAGING</span>
                                                <h4 className="h3-premium text-primary mb-0">{selectedPatient.stage}</h4>
                                            </div>
                                        </div>
                                        <div className="col-6">
                                            <div className="p-3 rounded-4 border border-light text-center">
                                                <span className="x-small text-muted fw-bold d-block mb-1">INTENSITY</span>
                                                <h4 className="h3-premium text-primary mb-0">{selectedPatient.ars_score}%</h4>
                                            </div>
                                        </div>
                                        <div className="col-12 mt-4">
                                            <h5 className="h4-premium mb-2">Automated Assessment</h5>
                                            <p className="body-premium text-secondary lh-lg mb-0 p-3 bg-light rounded-3 italic">
                                                {selectedPatient.interpretation}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            <style>{`
                .hover-bg-light:hover { background: #F8FAFC !important; }
                .max-w-400 { max-width: 400px; }
                .italic { font-style: italic; }
                
                /* ══ MODIFIED: SEPARATE STATIC LAVENDER CARDS ══ */
                .lavender-card-static {
                    background: linear-gradient(135deg, #F5F3FF 0%, #EDE9FE 100%) !important;
                    border: 1px solid rgba(139, 92, 246, 0.1) !important;
                    box-shadow: 0 10px 30px rgba(139, 92, 246, 0.05) !important;
                    position: relative;
                }

                .accuracy-card-medical {
                    background: linear-gradient(135deg, #F5F3FF 0%, #EDE9FE 100%) !important;
                    border: 1px solid rgba(139, 92, 246, 0.2) !important;
                    box-shadow: 0 10px 40px rgba(139, 92, 246, 0.08) !important;
                    position: relative;
                    overflow: hidden;
                }

                .accuracy-card-medical::after {
                    content: '';
                    position: absolute;
                    top: -50%; left: -50%; width: 200%; height: 200%;
                    background: linear-gradient(45deg, transparent, rgba(255, 255, 255, 0.5), transparent);
                    transform: rotate(45deg);
                    animation: shimmerMedical 6s infinite linear;
                    pointer-events: none;
                }
                @keyframes shimmerMedical {
                    0%   { transform: translateX(-150%) rotate(45deg); }
                    100% { transform: translateX(150%) rotate(45deg); }
                }
                .bg-medical-glow {
                    background: #FFFFFF;
                    border: 1px solid rgba(139, 92, 246, 0.1);
                    box-shadow: 0 4px 12px rgba(139, 92, 246, 0.05);
                }
                .pulse-medical {
                    animation: bloodPulse 2.5s infinite;
                    color: #10B981 !important;
                }
                .text-emerald-mass {
                    color: #10B981 !important;
                    font-weight: 900 !important;
                }
                .glow-green-text {
                    text-shadow: 0 0 15px rgba(16, 185, 129, 0.4);
                    font-size: 2.3rem !important;
                }
                .crazy-round-badge {
                    background: #10B981;
                    color: white;
                    width: 26px; height: 26px;
                    border-radius: 50%;
                    display: flex; align-items: center; justify-content: center;
                    box-shadow: 0 10px 20px rgba(16, 185, 129, 0.3);
                    border: 2px solid #FFF;
                    animation: badgeCrazy 4s infinite ease-in-out;
                }
                @keyframes badgeCrazy {
                    50% { transform: scale(1.2) rotate(360deg); }
                }
                .accuracy-label-sub {
                    font-size: 0.58rem;
                    color: var(--text-secondary);
                    font-weight: 800;
                    text-transform: uppercase;
                    letter-spacing: 0.5px;
                    white-space: nowrap;
                }
            `}</style>
        </div>
    );
};

export default Dashboard;
