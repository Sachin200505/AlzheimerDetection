import React, { useState, useEffect } from 'react';
import { Doughnut, Line, Bar } from 'react-chartjs-2';
import {
    Chart as ChartJS,
    ArcElement,
    Tooltip,
    Legend,
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    BarElement,
    Filler,
} from 'chart.js';
import { predict, getBiomarkerMetadata } from '../api';
import {
    Activity,
    ShieldCheck,
    Microscope,
    BookOpen as JournalMedical,
    FileDown as FileEarmarkArrowDown,
    User as Person,
    Droplet,
    Dna,
    Zap as LightningCharge,
    ChevronRight,
    Info as InfoCircle,
    Lock as ShieldLock,
    Lock,
    Activity as ClipboardPulse,
    LogOut,
    Search,
    Cpu,
    FileText as FileMedical
} from 'lucide-react';

ChartJS.register(
    ArcElement,
    Tooltip,
    Legend,
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    BarElement,
    Filler
);

const Dashboard = ({ user, onLogout }) => {
    const [patientData, setPatientData] = useState({
        patient_name: '',
        age: '',
        gender: 'Male',
        ab42: '',
        tau: '',
        ptau: '',
        apoe: '0'
    });

    const [result, setResult] = useState(null);
    const [loading, setLoading] = useState(false);
    const [loadingStep, setLoadingStep] = useState(0); // 0, 1, 2, 3
    const [biomarkerMeta, setBiomarkerMeta] = useState(null);

    useEffect(() => {
        const fetchMeta = async () => {
            try {
                const meta = await getBiomarkerMetadata();
                setBiomarkerMeta(meta);
            } catch (err) {
                console.error("Failed to fetch biomarker metadata", err);
            }
        };
        fetchMeta();
    }, []);

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setPatientData(prev => ({ ...prev, [name]: value }));
    };

    const runAnalysis = async (e) => {
        e.preventDefault();
        setLoading(true);
        setLoadingStep(1);

        // Simulate multi-stage loading as per original UI
        setTimeout(() => {
            setLoadingStep(2);
            setTimeout(() => {
                setLoadingStep(3);
                setTimeout(async () => {
                    try {
                        const data = await predict(patientData);
                        setResult(data);
                    } catch (err) {
                        alert("Error running analysis: " + (err.response?.data?.error || err.message));
                    } finally {
                        setLoading(false);
                        setLoadingStep(0);
                    }
                }, 800);
            }, 800);
        }, 800);
    };

    const handleGenerateReport = () => {
        if (!patientData.patient_name || !patientData.age) {
            alert("Please enter Patient Name and Age to generate the PDF report.");
            return;
        }
        // We'll use a form submission to the backend for PDF download
        const form = document.createElement('form');
        form.method = 'POST';
        form.action = '/api/report';
        form.target = '_blank';

        const fields = { ...patientData, action: 'generate_report' };
        for (const key in fields) {
            const input = document.createElement('input');
            input.type = 'hidden';
            input.name = key;
            input.value = fields[key];
            form.appendChild(input);
        }
        document.body.appendChild(form);
        form.submit();
        document.body.removeChild(form);
    };

    // --- Chart Configurations ---
    const getArsGaugeData = () => {
        if (!result) return null;
        const arsScore = parseFloat(result.ars_score);
        const arsColor = result.ars_cat === "Healthy" ? "#10b981" :
            result.ars_cat === "Low Risk" ? "#3b82f6" :
                result.ars_cat === "Moderate Risk" ? "#f59e0b" : "#ef4444";

        return {
            datasets: [{
                data: [arsScore, 100 - arsScore],
                backgroundColor: [arsColor, '#f1f5f9'],
                borderWidth: 0,
                circumference: 180,
                rotation: 270,
                cutout: '85%',
                borderRadius: 20
            }]
        };
    };

    const getProgressionData = () => {
        if (!result) return null;
        return {
            labels: ['Baseline', '1 Year', '3 Years', '5 Years'],
            datasets: [{
                label: 'Progression Risk %',
                data: [0, result.progression['1_year'], result.progression['3_year'], result.progression['5_year']],
                borderColor: '#6d28d9',
                borderWidth: 4,
                backgroundColor: 'rgba(109, 40, 217, 0.1)',
                fill: true,
                tension: 0.4,
                pointRadius: 6,
                pointBackgroundColor: '#fff',
                pointBorderColor: '#6d28d9',
                pointBorderWidth: 3,
                pointHoverRadius: 8
            }]
        };
    };

    const getShapData = () => {
        if (!result) return null;
        const mappedData = result.feature_names.map((name, i) => ({
            name: name,
            value: result.shap_values[i]
        })).sort((a, b) => Math.abs(b.value) - Math.abs(a.value)).slice(0, 10);

        return {
            labels: mappedData.map(d => d.name),
            datasets: [{
                label: 'Feature Impact (SHAP)',
                data: mappedData.map(d => d.value),
                backgroundColor: mappedData.map(d => d.value > 0 ? 'rgba(109, 40, 217, 0.7)' : 'rgba(239, 68, 68, 0.7)'),
                borderColor: mappedData.map(d => d.value > 0 ? '#6d28d9' : '#ef4444'),
                borderWidth: 1,
                borderRadius: 5
            }]
        };
    };

    return (
        <div className="min-vh-100">
            {/* Navbar */}
            <nav className="navbar sticky-top">
                <div className="container-fluid d-flex justify-content-between align-items-center">
                    <div className="d-flex align-items-center">
                        <div>
                            <h5 className="mb-0 fw-bold" style={{ fontSize: '1.15rem', color: 'var(--med-primary)', letterSpacing: '-0.5px' }}>AlzDetect AI</h5>
                            <p className="mb-0 x-small text-muted d-none d-sm-block">Clinical Decision Support v2.5</p>
                        </div>
                    </div>
                    <div className="d-flex align-items-center gap-3">
                        <span className="small text-muted d-none d-md-block">Dr. {user?.name || 'Physician'}</span>
                        <button className="btn btn-sm btn-outline-secondary export-btn py-1" onClick={onLogout} style={{ fontSize: '0.75rem' }}>
                            <LogOut size={14} className="me-1" /> Logout
                        </button>
                    </div>
                </div>
            </nav>

            {/* Loading Overlay */}
            {loading && (
                <div className="loading-overlay">
                    <div className="spinner-container">
                        <div className="spinner-border text-primary mb-4" style={{ width: '3rem', height: '3rem' }} role="status"></div>
                        <div className={`loading-step ${loadingStep === 1 ? 'active' : ''}`}><Search size={20} className="me-2" /> Running biomarker analysis...</div>
                        <div className={`loading-step ${loadingStep === 2 ? 'active' : ''}`}><Cpu size={20} className="me-2" /> Executing ML ensemble prediction...</div>
                        <div className={`loading-step ${loadingStep === 3 ? 'active' : ''}`}><FileMedical size={20} className="me-2" /> Generating clinical insights...</div>
                    </div>
                </div>
            )}

            <div className="dashboard-container">
                <form onSubmit={runAnalysis}>
                    {/* Row 1: Patient Input | Risk Score | Clinical Stage */}
                    <div className="row g-4 mb-4">
                        <div className="col-xl-6 col-md-12">
                            <div className="card">
                                <div className="card-header">
                                    <Person size={20} className="me-2" style={{ color: 'var(--med-primary)' }} />
                                    <h6>Patient Information System</h6>
                                </div>

                                <div className="input-section-title"><Activity size={14} className="me-2" /> Patient Details</div>
                                <div className="row g-3 mb-4">
                                    <div className="col-md-6">
                                        <label className="form-label">Full Name</label>
                                        <input type="text" className="form-control" name="patient_name" placeholder="E.g. Harold Finch" value={patientData.patient_name} onChange={handleInputChange} />
                                    </div>
                                    <div className="col-md-3">
                                        <label className="form-label">Age</label>
                                        <input type="number" className="form-control" name="age" value={patientData.age} onChange={handleInputChange} />
                                    </div>
                                    <div className="col-md-3">
                                        <label className="form-label">Gender</label>
                                        <select className="form-select" name="gender" value={patientData.gender} onChange={handleInputChange}>
                                            <option value="Male">Male</option>
                                            <option value="Female">Female</option>
                                        </select>
                                    </div>
                                </div>

                                <div className="input-section-title"><Droplet size={14} className="me-2" /> Clinical Biomarkers (Blood/Plasma)</div>
                                <div className="row g-3 mb-4">
                                    <div className="col-md-4">
                                        <label className="form-label">Aβ42 <span className="text-muted x-small">(pg/mL)</span></label>
                                        <input type="number" step="any" className="form-control" name="ab42" placeholder="800" value={patientData.ab42} onChange={handleInputChange} />
                                        <div className="x-small text-muted mt-1"><InfoCircle size={10} className="me-1" /> Low levels correlate with amyloid plaques.</div>
                                    </div>
                                    <div className="col-md-4">
                                        <label className="form-label">Total Tau <span className="text-muted x-small">(pg/mL)</span></label>
                                        <input type="number" step="any" className="form-control" name="tau" placeholder="350" value={patientData.tau} onChange={handleInputChange} />
                                        <div className="x-small text-muted mt-1"><InfoCircle size={10} className="me-1" /> High Tau indicates neuronal damage.</div>
                                    </div>
                                    <div className="col-md-4">
                                        <label className="form-label">pTau <span className="text-muted x-small">(pg/mL)</span></label>
                                        <input type="number" step="any" className="form-control" name="ptau" placeholder="75" value={patientData.ptau} onChange={handleInputChange} />
                                        <div className="x-small text-muted mt-1"><InfoCircle size={10} className="me-1" /> Marker for neurofibrillary tangles.</div>
                                    </div>
                                </div>

                                <div className="input-section-title"><Dna size={14} className="me-2" /> Genetic Risk Factor</div>
                                <div className="row g-3">
                                    <div className="col-md-5">
                                        <label className="form-label">APOE ε4 Genotype</label>
                                        <select className="form-select" name="apoe" value={patientData.apoe} onChange={handleInputChange} required>
                                            <option value="0">No (ε4 Non-carrier)</option>
                                            <option value="1">Yes (ε4 Carrier)</option>
                                        </select>
                                    </div>
                                    <div className="col-md-7 d-flex align-items-end">
                                        <button type="submit" className="btn-predict w-100">
                                            <LightningCharge size={18} className="me-2" /> Run Clinical Analysis
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Risk Score */}
                        <div className="col-xl-3 col-md-6">
                            <div className="card text-center">
                                <div className="card-header justify-content-center">
                                    <h6>Alzheimer Risk Score</h6>
                                </div>
                                {result ? (
                                    <>
                                        <div className="gauge-container">
                                            <Doughnut
                                                data={getArsGaugeData()}
                                                options={{
                                                    maintainAspectRatio: false,
                                                    plugins: { tooltip: { enabled: false } },
                                                    events: []
                                                }}
                                            />
                                            <div className="gauge-value">{result.ars_score}%</div>
                                        </div>
                                        <div className="mt-3">
                                            <div className={`risk-badge risk-${result.ars_cat.replace(' ', '')} mb-2`}>{result.ars_cat} Profile</div>
                                            <p className="text-muted px-2" style={{ fontSize: '0.75rem', lineHeight: '1.5', marginTop: '1.25rem' }}>
                                                Alzheimer Risk Score represents an aggregated biomarker-based estimate of potential neurodegenerative activity.
                                            </p>
                                        </div>
                                    </>
                                ) : (
                                    <div className="d-flex flex-column align-items-center justify-content-center h-100 text-muted" style={{ padding: '2rem 0' }}>
                                        <Activity size={48} style={{ opacity: 0.2, marginBottom: '1rem' }} />
                                        <p className="small">Awaiting analysis data</p>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Clinical Staging */}
                        <div className="col-xl-3 col-md-6">
                            <div className="card text-center">
                                <div className="card-header justify-content-center">
                                    <h6>Clinical Staging</h6>
                                </div>
                                {result ? (
                                    <>
                                        <div className="stage-banner mb-3">
                                            <div className="x-small text-muted text-uppercase fw-bold mb-1">Predicted Stage</div>
                                            <div className="stage-name">{result.stage}</div>
                                        </div>
                                        <div className="px-2 mt-3">
                                            <div className="d-flex justify-content-between x-small fw-bold mb-1">
                                                <span>Model Confidence</span>
                                                <span>{result.confidence}</span>
                                            </div>
                                            <div className="progress mb-2" style={{ height: '6px' }}>
                                                <div className="progress-bar bg-primary" role="progressbar" style={{ width: result.confidence }}></div>
                                            </div>
                                            <p className="x-small text-start text-muted mb-2">Profile matches characteristics of <strong>{result.stage}</strong> stage.</p>
                                            <p className="text-muted text-start" style={{ fontSize: '0.75rem', lineHeight: '1.5', marginTop: '1.25rem' }}>
                                                Clinical staging categorizes the condition based on biomarker patterns associated with AD progression.
                                            </p>
                                        </div>
                                    </>
                                ) : (
                                    <div className="d-flex flex-column align-items-center justify-content-center h-100 text-muted" style={{ padding: '2rem 0' }}>
                                        <ClipboardPulse size={48} style={{ opacity: 0.2, marginBottom: '1rem' }} />
                                        <p className="small">Enter patient data to see results</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Row 2: Biomarker Range Analysis | Progression Chart */}
                    <div className="row g-4 mb-4">
                        <div className="col-xl-7">
                            <div className="card">
                                <div className="card-header">
                                    <Activity size={20} className="me-2" />
                                    <h6>Interactive Biomarker Range Analysis</h6>
                                </div>
                                <div className="px-2">
                                    {result && biomarkerMeta ? (
                                        ['Aβ42', 'Tau', 'pTau'].map((key) => {
                                            const meta = biomarkerMeta[key];
                                            const val = patientData[key.toLowerCase().replace('β', 'b')];
                                            const pos = result.range_pos[key];
                                            return (
                                                <div className="col-12 mb-4" key={key}>
                                                    <div className="d-flex justify-content-between align-items-end mb-1">
                                                        <div>
                                                            <span className="fw-bold d-block">{key}</span>
                                                            <span className="x-small text-muted">{meta.desc}</span>
                                                        </div>
                                                        <span className="badge bg-light text-dark shadow-sm px-3 py-2 fw-bold">{val} {meta.unit}</span>
                                                    </div>
                                                    <div className="biomarker-track">
                                                        <div
                                                            className="biomarker-range-safe"
                                                            style={{
                                                                left: key === 'Aβ42' ? '40%' : '0',
                                                                width: key === 'Aβ42' ? '60%' : '45%',
                                                                background: 'var(--med-success)'
                                                            }}
                                                        ></div>
                                                        <div className="x-small text-muted position-absolute w-100 mt-2 d-flex justify-content-between" style={{ top: '10px' }}>
                                                            <span>{key === 'Aβ42' ? 'Abnormal (< 500)' : 'Normal Range'}</span>
                                                            <span>{key === 'Aβ42' ? 'Normal Range (> 1000)' : 'High Abnormal'}</span>
                                                        </div>
                                                        <div className="biomarker-marker" style={{ left: `${pos}%` }}></div>
                                                    </div>
                                                </div>
                                            )
                                        })
                                    ) : (
                                        <div className="col-12 text-center text-muted py-5">
                                            <Activity size={48} style={{ opacity: 0.2, marginBottom: '1rem' }} />
                                            <p className="small">Submit analysis to see range comparisons</p>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>

                        <div className="col-xl-5">
                            <div className="card">
                                <div className="card-header">
                                    <Activity size={20} className="me-2" />
                                    <h6>Disease Progression Projection</h6>
                                </div>
                                <div style={{ height: '300px' }}>
                                    {result ? (
                                        <Line
                                            data={getProgressionData()}
                                            options={{
                                                maintainAspectRatio: false,
                                                plugins: { legend: { display: false } },
                                                scales: {
                                                    y: { beginAtZero: true, max: 100 },
                                                    x: { grid: { display: false } }
                                                }
                                            }}
                                        />
                                    ) : (
                                        <div className="d-flex flex-column align-items-center justify-content-center h-100 text-muted">
                                            <Activity size={48} style={{ opacity: 0.2, marginBottom: '1rem' }} />
                                            <span className="small">Projection awaiting data</span>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Row 3: Metrics | SHAP */}
                    <div className="row g-4 mb-4">
                        <div className="col-xl-6">
                            <div className="card">
                                <div className="card-header">
                                    <Microscope size={20} className="me-2" />
                                    <h6>Diagnostic Ratio Insight</h6>
                                </div>
                                {result ? (
                                    <div className="row g-3">
                                        <div className="col-md-6">
                                            <div className="ratio-box">
                                                <div>
                                                    <div className="x-small text-muted fw-bold text-uppercase">Tau / Aβ42</div>
                                                    <div className="fs-4 fw-bold">{(parseFloat(patientData.tau) / parseFloat(patientData.ab42)).toFixed(2)}</div>
                                                </div>
                                                <span className={`badge bg-${result.ratio_stats.tau_ab42.color} p-2`}>{result.ratio_stats.tau_ab42.label}</span>
                                            </div>
                                        </div>
                                        <div className="col-md-6">
                                            <div className="ratio-box">
                                                <div>
                                                    <div className="x-small text-muted fw-bold text-uppercase">pTau / Aβ42</div>
                                                    <div className="fs-4 fw-bold">{(parseFloat(patientData.ptau) / parseFloat(patientData.ab42)).toFixed(3)}</div>
                                                </div>
                                                <span className={`badge bg-${result.ratio_stats.ptau_ab42.color} p-2`}>{result.ratio_stats.ptau_ab42.label}</span>
                                            </div>
                                        </div>
                                        <div className="mt-4">
                                            <div className="fw-bold small text-primary mb-2">Diagnostic Perspective:</div>
                                            <div className="interpretation-text m-0 small">{result.interpretation}</div>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="text-center text-muted py-5">
                                        <Microscope size={48} style={{ opacity: 0.2, marginBottom: '1rem' }} />
                                        <p className="small">Ratio analysis available after submission</p>
                                    </div>
                                )}
                            </div>
                        </div>

                        <div className="col-xl-6">
                            <div className="card">
                                <div className="card-header">
                                    <ShieldCheck size={20} className="me-2" />
                                    <h6>AI Explainability (SHAP Metrics)</h6>
                                </div>
                                <div style={{ height: '300px' }}>
                                    {result ? (
                                        <Bar
                                            data={getShapData()}
                                            options={{
                                                indexAxis: 'y',
                                                maintainAspectRatio: false,
                                                plugins: { legend: { display: false } },
                                                scales: {
                                                    x: { grid: { color: '#f1f5f9' } },
                                                    y: { grid: { display: false } }
                                                }
                                            }}
                                        />
                                    ) : (
                                        <div className="d-flex flex-column align-items-center justify-content-center h-100 text-muted">
                                            <ShieldLock size={48} style={{ opacity: 0.2, marginBottom: '1rem' }} />
                                            <span className="small">SHAP values calculated after analysis</span>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Row 4: Recommendations | Export */}
                    <div className="row g-4">
                        <div className="col-md-8">
                            <div className="card">
                                <div className="card-header">
                                    <JournalMedical size={20} className="me-2" />
                                    <h6>Clinical Recommendations</h6>
                                </div>
                                <div className="row">
                                    {result ? (
                                        result.recommendations.map((rec, i) => (
                                            <div className="col-md-6" key={i}>
                                                <div className="recommendation-pill">
                                                    <ShieldCheck size={16} className="me-2" style={{ color: 'var(--med-primary)' }} />
                                                    <span className="small">{rec}</span>
                                                </div>
                                            </div>
                                        ))
                                    ) : (
                                        <div className="text-center text-muted py-3">
                                            <JournalMedical size={48} style={{ opacity: 0.2, marginBottom: '1rem' }} />
                                            <p className="small">Recommendations will be generated based on results</p>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>

                        <div className="col-md-4">
                            <div className="card">
                                <div className="card-header">
                                    <FileEarmarkArrowDown size={20} className="me-2" />
                                    <h6>Export Options</h6>
                                </div>
                                <button
                                    type="button"
                                    onClick={handleGenerateReport}
                                    className="btn btn-outline-primary d-flex justify-content-between align-items-center w-100 py-2"
                                    disabled={!result}
                                >
                                    <span><FileMedical size={18} className="me-2" /> Clinical PDF Report</span>
                                    <ChevronRight size={16} />
                                </button>
                            </div>
                        </div>
                    </div>
                </form>
            </div>

            <footer className="text-center py-5 text-muted x-small">
                <p className="mb-1 fw-bold">AlzDetect Research Institute | Confidential Medical Data</p>
                <p>&copy; 2026 AI-Powered Clinical Support Platform. All Rights Reserved.</p>
            </footer>
        </div>
    );
};

export default Dashboard;
