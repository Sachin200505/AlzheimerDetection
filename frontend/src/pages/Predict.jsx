import React, { useState, useRef, useEffect } from 'react';
import { Doughnut } from 'react-chartjs-2';
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from 'chart.js';
ChartJS.register(ArcElement, Tooltip, Legend);

import {
    User, Phone, Droplet, Dna, Zap, BrainCircuit, FileText,
    ArrowRight, ChevronDown, Shield, ClipboardCheck, Info,
    AlertTriangle, CheckCircle2, Activity, ArrowDown, RefreshCw,
} from 'lucide-react';
import { predict, getPatients } from '../api';

/* ── Country codes ────────────────────────────────── */
const CC = [
    { code: '+91', flag: '🇮🇳' }, { code: '+1', flag: '🇺🇸' },
    { code: '+44', flag: '🇬🇧' }, { code: '+971', flag: '🇦🇪' },
    { code: '+65', flag: '🇸🇬' }, { code: '+61', flag: '🇦🇺' },
    { code: '+81', flag: '🇯🇵' }, { code: '+49', flag: '🇩🇪' },
];

/* ── Biomarker metadata ───────────────────────────── */
const BIO = [
    {
        id: 'ab42', label: 'Aβ42', name: 'Amyloid Beta-42', unit: 'pg/mL',
        clr: '#6366F1',
        why: 'Low Aβ42 in CSF signals amyloid plaque build-up — the earliest hallmark of Alzheimer\'s disease.',
    },
    {
        id: 'tau', label: 'Tau', name: 'Total Tau Protein', unit: 'pg/mL',
        clr: '#8B5CF6',
        why: 'Elevated total-tau reflects neuronal death and axonal damage caused by Alzheimer\'s pathology.',
    },
    {
        id: 'ptau', label: 'pTau', name: 'Phospho-Tau 181', unit: 'pg/mL',
        clr: '#EF4444',
        why: 'High pTau-181 is the most specific CSF marker for Alzheimer\'s neurofibrillary tangle formation.',
    },
];

/* ── Stage colour map ─────────────────────────────── */
const STAGE = {
    'Non-Demented': { c: '#10B981', bg: 'rgba(16,185,129,0.08)', ring: 'rgba(16,185,129,0.2)' },
    'Mild Demented': { c: '#F59E0B', bg: 'rgba(245,158,11,0.08)', ring: 'rgba(245,158,11,0.2)' },
    'Moderate Demented': { c: '#EF4444', bg: 'rgba(239,68,68,0.08)', ring: 'rgba(239,68,68,0.2)' },
    'Severe Demented': { c: '#7C3AED', bg: 'rgba(124,58,237,0.08)', ring: 'rgba(124,58,237,0.2)' },
};
const sc = (s) => {
    const stage = (s === 'Mild Cognitive Impairment' || s === 'MCI') ? 'Mild Demented' : s;
    return STAGE[stage] || { c: '#8B5CF6', bg: 'rgba(139, 92, 246, 0.08)', ring: 'rgba(139, 92, 246, 0.2)' };
};

/* ─────────────────────────────────────────────────── */
export default function Predict() {
    const [form, setForm] = useState({
        patient_name: '', age: '', gender: 'Male',
        phone: '', country_code: '+91',
        ab42: '', tau: '', ptau: '', apoe: '0',
    });
    const [result, setResult] = useState(null);
    const [suggestions, setSuggestions] = useState([]);
    const [showSug, setShowSug] = useState(false);
    const [loading, setLoading] = useState(false);
    const [step, setStep] = useState(0);
    const [error, setError] = useState('');
    const resultsRef = useRef(null);

    const set = (k, v) => setForm(p => ({ ...p, [k]: v }));

    // Auto-search logic
    useEffect(() => {
        const timeout = setTimeout(async () => {
            const query = form.patient_name || form.phone;
            if (query.length > 2) {
                try {
                    const res = await getPatients(query, 1, 5);
                    setSuggestions(res.data || []);
                    setShowSug(res.data?.length > 0);
                } catch (e) {
                    console.error("Search failed");
                }
            } else {
                setSuggestions([]);
                setShowSug(false);
            }
        }, 400);
        return () => clearTimeout(timeout);
    }, [form.patient_name, form.phone]);

    const selectPatient = (p) => {
        setForm(prev => ({
            ...prev,
            patient_name: p.name,
            age: p.age,
            gender: p.gender,
            phone: p.phone.split(' ').pop(), // Assuming format "+91 8888888"
            country_code: p.phone.split(' ')[0] || '+91',
            patient_id: p.patient_id
        }));
        setShowSug(false);
    };

    const onChange = e => { set(e.target.name, e.target.value); setError(''); };

    /* scroll to results after loading */
    useEffect(() => {
        if (result && resultsRef.current) {
            resultsRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    }, [result]);

    const run = async (e) => {
        e.preventDefault();
        if (!form.ab42 || !form.tau || !form.ptau) {
            setError('All three CSF biomarker values are required to proceed.');
            return;
        }
        setResult(null);
        setLoading(true);
        for (let i = 1; i <= 3; i++) {
            setStep(i);
            await new Promise(r => setTimeout(r, 700));
        }
        try {
            const data = await predict({ ...form, phone: `${form.country_code} ${form.phone}` });
            setResult(data);
        } catch (err) {
            setError(err.response?.data?.error || err.message || 'Analysis failed. Retry.');
        } finally {
            setLoading(false);
            setStep(0);
        }
    };

    const reset = () => {
        setResult(null); setError('');
        setForm({ patient_name: '', age: '', gender: 'Male', phone: '', country_code: '+91', ab42: '', tau: '', ptau: '', apoe: '0' });
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const cfg = result ? sc(result.stage) : null;
    const arsP = result ? Math.min(parseFloat(result.ars_score) || 0, 100) : 0;
    const STEPS = ['Extracting molecular features…', 'Running neural inference…', 'Validating clinical stage…'];

    return (
        <div className="pg-root">
            {/* Ambient orbs */}
            <div className="pg-orb pg-orb1" />
            <div className="pg-orb pg-orb2" />
            <div className="pg-orb pg-orb3" />

            {/* ══════════════════════════════════════════
                PAGE HERO
            ══════════════════════════════════════════ */}
            <div className="pg-hero">
                <div className="pg-hero-badge">
                    <span className="pg-pulse" />
                    AI DIAGNOSTIC ENGINE · ONLINE
                </div>
                <h1 className="pg-hero-title">
                    Alzheimer's&nbsp;
                    <span className="pg-hero-accent">Risk Assessment</span>
                </h1>
                <p className="pg-hero-sub">
                    Enter patient demographics and CSF biomarker values to receive
                    an AI-powered clinical staging diagnosis with confidence scores.
                </p>
            </div>

            {/* ══════════════════════════════════════════
                INPUT FORM
            ══════════════════════════════════════════ */}
            <form className="pg-form-wrap" onSubmit={run}>
                <div className="pg-form-grid">

                    {/* ── Card 1: Patient Details ── */}
                    <div className="pg-card pg-card-patient">
                        <div className="pg-card-head">
                            <div className="pg-card-icon" style={{ '--ic': '#6366F1' }}>
                                <User size={20} />
                            </div>
                            <div>
                                <div className="pg-card-title">Patient Identification</div>
                                <div className="pg-card-sub">Demographics & contact information</div>
                            </div>
                        </div>

                        <div className="pg-fields">
                            <div className="pg-field-wrap pg-full" style={{ position: 'relative' }}>
                                <label className="pg-label">Full Legal Name</label>
                                <input className="pg-input" type="text" name="patient_name"
                                    autoComplete="off"
                                    placeholder="e.g. Ramesh Kumar" value={form.patient_name}
                                    onChange={onChange} required />

                                {showSug && (
                                    <div className="pg-sug-list">
                                        <div className="pg-sug-head">Existing Patient Records Match</div>
                                        {suggestions.map((p, i) => (
                                            <div key={i} className="pg-sug-item" onClick={() => selectPatient(p)}>
                                                <div className="pg-sug-avatar">{p.name[0]}</div>
                                                <div className="pg-sug-body">
                                                    <div className="pg-sug-name">{p.name}</div>
                                                    <div className="pg-sug-meta">{p.phone} · {p.age}y · {p.gender}</div>
                                                </div>
                                                <div className="pg-sug-fill">Auto-fill</div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>

                            <div className="pg-field-wrap">
                                <label className="pg-label">Gender</label>
                                <div className="pg-sel-wrap">
                                    <select className="pg-input pg-select" name="gender" value={form.gender} onChange={onChange}>
                                        <option value="Male">Male</option>
                                        <option value="Female">Female</option>
                                        <option value="Other">Other</option>
                                    </select>
                                    <ChevronDown size={14} className="pg-chev" />
                                </div>
                            </div>

                            <div className="pg-field-wrap">
                                <label className="pg-label">Age (years)</label>
                                <input className="pg-input" type="number" name="age"
                                    placeholder="e.g. 65" value={form.age}
                                    onChange={onChange} required />
                            </div>

                            <div className="pg-field-wrap pg-full">
                                <label className="pg-label">Contact Number</label>
                                <div className="pg-phone-row">
                                    <div className="pg-sel-wrap" style={{ width: '120px', flexShrink: 0 }}>
                                        <select className="pg-input pg-select" name="country_code"
                                            value={form.country_code} onChange={onChange}>
                                            {CC.map(c => (
                                                <option key={c.code} value={c.code}>{c.flag} {c.code}</option>
                                            ))}
                                        </select>
                                        <ChevronDown size={12} className="pg-chev" />
                                    </div>
                                    <input className="pg-input" style={{ flex: 1 }} type="tel" name="phone"
                                        placeholder="98XXXXXXXX" value={form.phone}
                                        onChange={onChange} required />
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* ── Card 2: CSF Biomarkers ── */}
                    <div className="pg-card pg-card-bio">
                        <div className="pg-card-head">
                            <div className="pg-card-icon" style={{ '--ic': '#0EA5E9' }}>
                                <Droplet size={20} />
                            </div>
                            <div>
                                <div className="pg-card-title">CSF Biomarkers</div>
                                <div className="pg-card-sub">Cerebrospinal fluid marker values in pg/mL</div>
                            </div>
                        </div>

                        <div className="pg-bio-grid">
                            {BIO.map(b => (
                                <div key={b.id} className="pg-bio-slot" style={{ '--bc': b.clr }}>
                                    <div className="pg-bio-top">
                                        <div>
                                            <div className="pg-bio-name">{b.label}</div>
                                            <div className="pg-bio-fullname">{b.name}</div>
                                        </div>
                                        <div className="pg-bio-unit">{b.unit}</div>
                                    </div>
                                    <input
                                        className="pg-bio-num"
                                        type="number" step="any"
                                        name={b.id} placeholder="—"
                                        value={form[b.id]} onChange={onChange} required
                                    />
                                    <div className="pg-bio-tip">
                                        <Info size={10} className="pg-tip-icon" />
                                        <span>{b.why}</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* ── Card 3: Genetic Marker ── */}
                    <div className="pg-card pg-card-apoe">
                        <div className="pg-card-head">
                            <div className="pg-card-icon" style={{ '--ic': '#7C3AED' }}>
                                <Dna size={20} />
                            </div>
                            <div>
                                <div className="pg-card-title">APOE Genotype</div>
                                <div className="pg-card-sub">ε4 allele genetic risk status</div>
                            </div>
                        </div>

                        <div className="pg-apoe-body">
                            <div className="pg-apoe-opts">
                                {[{ v: '0', lbl: 'ε4 Negative', hint: 'No elevated genetic risk detected.' },
                                { v: '1', lbl: 'ε4 Positive', hint: '3× higher Alzheimer\'s risk — accelerates amyloid build-up.' }].map(o => (
                                    <button
                                        key={o.v} type="button"
                                        className={`pg-apoe-opt ${form.apoe === o.v ? 'pg-apoe-active' : ''}`}
                                        onClick={() => set('apoe', o.v)}
                                    >
                                        <div className="pg-apoe-check">
                                            {form.apoe === o.v && <CheckCircle2 size={16} />}
                                        </div>
                                        <div>
                                            <div className="pg-apoe-lbl">{o.lbl}</div>
                                            <div className="pg-apoe-hint">{o.hint}</div>
                                        </div>
                                    </button>
                                ))}
                            </div>

                            <div className="pg-apoe-tip">
                                <Info size={11} className="pg-tip-icon" />
                                <span>
                                    APOE ε4 is the primary genetic risk factor for late-onset Alzheimer's.
                                    Each ε4 allele raises risk 2–3× by accelerating amyloid deposition in the brain.
                                </span>
                            </div>
                        </div>
                    </div>

                </div>

                {/* Error */}
                {error && (
                    <div className="pg-error">
                        <AlertTriangle size={16} />
                        <span>{error}</span>
                    </div>
                )}

                {/* Submit */}
                <div className="pg-submit-row">
                    <button className="pg-submit" type="submit" disabled={loading}>
                        {loading ? (
                            <>
                                <span className="pg-spin" />
                                <span>{STEPS[step - 1] || 'Analysing…'}</span>
                            </>
                        ) : (
                            <>
                                <Zap size={18} fill="white" />
                                <span>Run AI Diagnostics</span>
                                <ArrowRight size={18} />
                            </>
                        )}
                    </button>
                    {result && (
                        <button className="pg-reset" type="button" onClick={reset}>
                            <RefreshCw size={15} /> New Assessment
                        </button>
                    )}
                </div>
            </form>

            {/* ══════════════════════════════════════════
                LOADING PROGRESS BAR
            ══════════════════════════════════════════ */}
            {loading && (
                <div className="pg-progress-area">
                    <div className="pg-progress-track">
                        <div className="pg-progress-fill" style={{ width: `${(step / 3) * 100}%` }} />
                    </div>
                    <div className="pg-progress-steps">
                        {STEPS.map((s, i) => (
                            <div key={i} className={`pg-pstep ${step > i ? 'pg-done' : step === i + 1 ? 'pg-active' : ''}`}>
                                <div className="pg-pstep-dot" />
                                <span>{s}</span>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* ══════════════════════════════════════════
                RESULTS SECTION
            ══════════════════════════════════════════ */}
            {result && !loading && (
                <div className="pg-results" ref={resultsRef}>
                    <div className="pg-results-divider">
                        <ArrowDown size={18} />
                        <span>Diagnostic Results</span>
                    </div>

                    {/* ── Hero: Stage + Gauge ── */}
                    <div className="pg-res-hero" style={{ '--sc': cfg.c, '--sb': cfg.bg, '--sr': cfg.ring }}>
                        {/* Left: Stage verdict */}
                        <div className="pg-res-left">
                            <div className="pg-res-conf">{result.confidence} Confidence</div>
                            <h1 className="pg-res-stage" style={{ color: cfg.c }}>
                                {result.stage === 'Mild Cognitive Impairment' ? 'Mild Demented' : result.stage}
                            </h1>
                            <div className="pg-res-arccat">
                                <span className="pg-arccat-pill" style={{ background: cfg.bg, color: cfg.c }}>
                                    {result.ars_cat}
                                </span>
                                <span className="pg-arccat-date">
                                    {new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' })}
                                </span>
                            </div>

                            {/* Confidence bar */}
                            <div className="pg-conf-bar-wrap">
                                <div className="pg-conf-bar-bg">
                                    <div className="pg-conf-bar-fill"
                                        style={{ width: result.confidence, background: cfg.c }} />
                                </div>
                                <span className="pg-conf-num" style={{ color: cfg.c }}>{result.confidence}</span>
                            </div>
                        </div>

                        {/* Right: Gauge */}
                        <div className="pg-res-right">
                            <div className="pg-gauge-card">
                                <div className="pg-gauge-label">Alzheimer's Risk Index</div>
                                <div className="pg-gauge-chart" style={{ position: 'relative', width: 200, height: 200 }}>
                                    <Doughnut
                                        data={{
                                            datasets: [{
                                                data: [arsP, 100 - arsP],
                                                backgroundColor: [cfg.c, '#F1F5F9'],
                                                borderWidth: 0,
                                                cutout: '80%',
                                                borderRadius: 24,
                                            }]
                                        }}
                                        options={{
                                            maintainAspectRatio: false,
                                            plugins: { tooltip: { enabled: false }, legend: { display: false } },
                                            rotation: -90, circumference: 180,
                                        }}
                                    />
                                    <div className="pg-gauge-center">
                                        <span className="pg-gauge-val" style={{ color: cfg.c }}>{result.ars_score}</span>
                                        <span className="pg-gauge-lbl">/ 100</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* ── Interpretation ── */}
                    <div className="pg-res-section">
                        <div className="pg-res-sec-title">
                            <Activity size={15} />
                            Clinical Interpretation
                        </div>
                        <blockquote className="pg-interpretation">
                            {result.interpretation}
                        </blockquote>
                    </div>

                    {/* ── Biomarker Values ── */}
                    <div className="pg-res-section">
                        <div className="pg-res-sec-title">
                            <Droplet size={15} />
                            Biomarker Values Submitted
                        </div>
                        <div className="pg-bio-vals">
                            {[
                                { lbl: 'Aβ42', val: form.ab42, unit: 'pg/mL', c: '#6366F1' },
                                { lbl: 'Tau', val: form.tau, unit: 'pg/mL', c: '#F59E0B' },
                                { lbl: 'pTau', val: form.ptau, unit: 'pg/mL', c: '#EF4444' },
                                { lbl: 'APOE', val: form.apoe === '1' ? 'ε4+' : 'ε4−', unit: 'Genotype', c: '#7C3AED' },
                            ].map((b, i) => (
                                <div key={i} className="pg-bio-val-card" style={{ '--bc': b.c }}>
                                    <div className="pg-bvc-top">
                                        <span className="pg-bvc-dot" />
                                        <span className="pg-bvc-lbl">{b.lbl}</span>
                                    </div>
                                    <div className="pg-bvc-val">{b.val}</div>
                                    <div className="pg-bvc-unit">{b.unit}</div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* ── Recommendations ── */}
                    {result.recommendations?.length > 0 && (
                        <div className="pg-res-section">
                            <div className="pg-res-sec-title">
                                <ClipboardCheck size={15} />
                                Clinical Directives
                            </div>
                            <div className="pg-recs">
                                {result.recommendations.map((r, i) => (
                                    <div key={i} className="pg-rec" style={{ '--sc': cfg.c }}>
                                        <div className="pg-rec-num">{i + 1}</div>
                                        <p className="pg-rec-text">{r}</p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* ── Actions ── */}
                    <div className="pg-res-actions">
                        <button className="pg-action-primary" onClick={() => {
                            const f = document.createElement('form');
                            f.method = 'POST'; f.action = '/api/report'; f.target = '_blank';
                            const p = {
                                ...form,
                                phone: `${form.country_code} ${form.phone}`,
                                patient_id: result?.patient_id
                            };
                            Object.entries(p).forEach(([k, v]) => {
                                const i = document.createElement('input');
                                i.type = 'hidden'; i.name = k; i.value = v;
                                f.appendChild(i);
                            });
                            document.body.appendChild(f); f.submit(); document.body.removeChild(f);
                        }}>
                            <FileText size={16} /> Download Clinical Report (PDF)
                        </button>
                        <button className="pg-action-ghost" onClick={reset}>
                            <RefreshCw size={15} /> New Assessment
                        </button>
                    </div>
                </div>
            )}


            {/* ════════ ALL STYLES ════════════════════════════════════════ */}
            <style>{`
                /* Reset & Base */
                .pg-root {
                    min-height: 100vh;
                    background: linear-gradient(180deg, #F8F9FF 0%, #FFFFFF 60%);
                    padding: 0 0 5rem;
                    font-family: 'Inter', sans-serif;
                    position: relative;
                    width: 100%;
                    max-width: 100%;
                    overflow-x: hidden;
                    display: flex;
                    flex-direction: column;
                }

                /* Orbs */
                .pg-orb {
                    position: fixed; border-radius: 50%;
                    filter: blur(100px); pointer-events: none; z-index: 0;
                }
                .pg-orb1 { width: 600px; height: 600px; background: radial-gradient(circle, rgba(99,102,241,0.07) 0%, transparent 70%); top: -180px; right: -120px; }
                .pg-orb2 { width: 500px; height: 500px; background: radial-gradient(circle, rgba(14,165,233,0.05) 0%, transparent 70%); bottom: 0; left: -100px; }
                .pg-orb3 { width: 400px; height: 400px; background: radial-gradient(circle, rgba(16,185,129,0.04) 0%, transparent 70%); top: 50%; left: 50%; transform: translate(-50%,-50%); }

                /* ── HERO ── */
                .pg-hero {
                    position: relative; z-index: 1;
                    text-align: center;
                    padding: 4rem 1.5rem 3rem;
                    margin: 0;
                }
                .pg-hero-badge {
                    display: inline-flex; align-items: center; gap: 0.5rem;
                    background: rgba(99,102,241,0.08);
                    border: 1px solid rgba(99,102,241,0.2);
                    border-radius: 100px; padding: 0.4rem 1rem;
                    font-size: 0.62rem; font-weight: 800;
                    letter-spacing: 0.12em; text-transform: uppercase; color: #6366F1;
                    font-family: 'Plus Jakarta Sans', sans-serif;
                    margin-bottom: 1.25rem;
                }
                .pg-pulse {
                    width: 7px; height: 7px; border-radius: 50%;
                    background: #10B981;
                    box-shadow: 0 0 0 0 rgba(16,185,129,.5);
                    animation: hPulse 2s infinite;
                }
                @keyframes hPulse {
                    0%   { box-shadow: 0 0 0 0 rgba(16,185,129,.5); }
                    70%  { box-shadow: 0 0 0 8px rgba(16,185,129,0); }
                    100% { box-shadow: 0 0 0 0 rgba(16,185,129,0); }
                }
                .pg-hero-title {
                    font-family: 'Plus Jakarta Sans', sans-serif;
                    font-size: clamp(2rem, 4vw, 3rem);
                    font-weight: 900; letter-spacing: -0.04em;
                    color: #0F172A; margin: 0 0 0.75rem; line-height: 1.1;
                }
                .pg-hero-accent {
                    background: linear-gradient(135deg, #6366F1, #818CF8);
                    -webkit-background-clip: text; -webkit-text-fill-color: transparent;
                }
                .pg-hero-sub {
                    font-size: 0.95rem; color: #64748B; line-height: 1.7;
                    width: 100%; margin: 0;
                }

                /* ── FORM WRAP ── */
                .pg-form-wrap {
                    position: relative; z-index: 1;
                    padding: 0 1.5rem;
                    margin: 0;
                    display: flex;
                    flex-direction: column;
                }
                .pg-form-grid {
                    display: flex;
                    flex-direction: column;
                    gap: 1.5rem;
                    margin-bottom: 2rem;
                }

                /* ── CARD ── */
                .pg-card {
                    background: white;
                    border: 1px solid rgba(99,102,241,0.09);
                    border-radius: 22px;
                    padding: 1.75rem;
                    box-shadow: 0 2px 4px rgba(0,0,0,0.02), 0 16px 40px rgba(99,102,241,0.06);
                    display: flex; flex-direction: column; gap: 1.5rem;
                }
                .pg-card-head {
                    display: flex; align-items: center; gap: 0.9rem;
                }
                .pg-card-icon {
                    width: 46px; height: 46px; border-radius: 14px; flex-shrink: 0;
                    background: color-mix(in srgb, var(--ic) 12%, white);
                    border: 1px solid color-mix(in srgb, var(--ic) 20%, transparent);
                    color: var(--ic);
                    display: flex; align-items: center; justify-content: center;
                    box-shadow: 0 4px 12px color-mix(in srgb, var(--ic) 15%, transparent);
                }
                .pg-card-title {
                    font-family: 'Plus Jakarta Sans', sans-serif;
                    font-size: 0.95rem; font-weight: 800; color: #0F172A; margin: 0;
                }
                .pg-card-sub {
                    font-size: 0.72rem; color: #94A3B8; font-weight: 500; margin-top: 0.15rem;
                }

                /* ── FIELDS ── */
                .pg-fields { 
                    display: flex; 
                    flex-direction: column; 
                    gap: 1rem; 
                }
                .pg-full   { width: 100%; }
                .pg-field-wrap { display: flex; flex-direction: column; gap: 0.4rem; }
                .pg-label {
                    font-size: 0.67rem; font-weight: 700; color: #64748B;
                    text-transform: uppercase; letter-spacing: 0.08em;
                    font-family: 'Plus Jakarta Sans', sans-serif;
                }
                .pg-input {
                    width: 100%; height: 48px;
                    background: #F8FAFC;
                    border: 1.5px solid #F1F5F9;
                    border-radius: 12px;
                    padding: 0 1rem;
                    font-size: 0.875rem; font-weight: 600;
                    color: #1E293B; font-family: 'Inter', sans-serif;
                    outline: none;
                    transition: border-color .22s, box-shadow .22s, background .22s;
                }
                .pg-input:focus {
                    border-color: #6366F1; background: white;
                    box-shadow: 0 0 0 4px rgba(99,102,241,0.1);
                }
                .pg-input::placeholder { color: #CBD5E1; font-weight: 500; }
                .pg-sel-wrap  { position: relative; }
                .pg-select    { appearance: none; cursor: pointer; padding-right: 2.25rem; }
                .pg-chev      { position: absolute; right: 0.9rem; top: 50%; transform: translateY(-50%); color: #94A3B8; pointer-events: none; }
                .pg-phone-row { display: flex; gap: 0.6rem; }

                /* ── SUGGESTIONS ── */
                .pg-sug-list {
                    position: absolute; top: calc(100% + 5px); left: 0; right: 0;
                    background: white; border: 1px solid #E2E8F0;
                    border-radius: 16px; box-shadow: 0 10px 40px rgba(0,0,0,0.1);
                    z-index: 1000; overflow: hidden;
                    animation: sugSlide .2s ease-out;
                }
                @keyframes sugSlide { from { opacity: 0; transform: translateY(-10px); } to { opacity: 1; transform: translateY(0); } }
                .pg-sug-head {
                    background: #F8FAFC; padding: 0.75rem 1rem;
                    font-size: 0.6rem; font-weight: 800; color: #94A3B8;
                    text-transform: uppercase; letter-spacing: 0.05em;
                }
                .pg-sug-item {
                    padding: 0.75rem 1rem; display: flex; align-items: center; gap: 0.9rem;
                    cursor: pointer; transition: all .2s;
                }
                .pg-sug-item:hover { background: #F1F5F9; }
                .pg-sug-avatar {
                    width: 32px; height: 32px; border-radius: 8px;
                    background: #6366F1; color: white;
                    display: flex; align-items: center; justify-content: center;
                    font-weight: 800; font-size: 0.8rem;
                }
                .pg-sug-body { flex: 1; }
                .pg-sug-name { font-size: 0.85rem; font-weight: 700; color: #1E293B; }
                .pg-sug-meta { font-size: 0.65rem; color: #94A3B8; }
                .pg-sug-fill {
                    font-size: 0.6rem; font-weight: 800; color: #6366F1;
                    padding: 0.3rem 0.6rem; background: rgba(99,102,241,0.1);
                    border-radius: 6px; text-transform: uppercase;
                }

                /* ── BIOMARKER GRID ── */
                .pg-bio-grid {
                    display: flex;
                    flex-direction: column;
                    gap: 1rem;
                }
                .pg-bio-slot {
                    background: #FAFBFF;
                    border: 1.5px solid #F1F5F9;
                    border-radius: 16px;
                    padding: 1.1rem 1.1rem 0.85rem;
                    position: relative;
                    transition: border-color .2s, box-shadow .2s, transform .2s;
                    cursor: default;
                }
                .pg-bio-slot:hover {
                    border-color: color-mix(in srgb, var(--bc) 35%, transparent);
                    box-shadow: 0 8px 24px rgba(0,0,0,0.05);
                    transform: translateY(-2px);
                }
                .pg-bio-slot:focus-within {
                    border-color: var(--bc);
                    box-shadow: 0 0 0 4px color-mix(in srgb, var(--bc) 12%, transparent);
                }
                .pg-bio-slot::before {
                    content: '';
                    position: absolute; top: 0; left: 0; right: 0; height: 3px;
                    background: var(--bc); border-radius: 16px 16px 0 0;
                    transition: opacity .2s; opacity: 0;
                }
                .pg-bio-slot:hover::before, .pg-bio-slot:focus-within::before { opacity: 1; }
                .pg-bio-top {
                    display: flex; align-items: flex-start;
                    justify-content: space-between; margin-bottom: 0.65rem;
                }
                .pg-bio-name {
                    font-family: 'Plus Jakarta Sans', sans-serif;
                    font-size: 0.78rem; font-weight: 800; color: #0F172A;
                }
                .pg-bio-fullname { font-size: 0.6rem; color: #94A3B8; font-weight: 500; margin-top: 0.1rem; }
                .pg-bio-unit {
                    font-size: 0.6rem; font-weight: 700; color: var(--bc);
                    background: color-mix(in srgb, var(--bc) 10%, white);
                    border: 1px solid color-mix(in srgb, var(--bc) 20%, transparent);
                    padding: 0.2rem 0.5rem; border-radius: 6px;
                }
                .pg-bio-num {
                    width: 100%; border: none; background: transparent;
                    font-family: 'Plus Jakarta Sans', sans-serif;
                    font-size: 1.6rem; font-weight: 900;
                    color: #0F172A; letter-spacing: -0.04em; outline: none;
                    margin-bottom: 0.5rem; padding: 0;
                }
                .pg-bio-num::placeholder { color: #E2E8F0; }

                /* Tooltip */
                .pg-bio-tip, .pg-apoe-tip {
                    display: flex; align-items: flex-start; gap: 0.35rem;
                    font-size: 0.62rem; color: #94A3B8; font-weight: 500; line-height: 1.5;
                    border-top: 1px solid #F1F5F9; padding-top: 0.6rem;
                    font-family: 'Inter', sans-serif;
                }
                .pg-tip-icon { flex-shrink: 0; color: #CBD5E1; margin-top: 1px; }

                /* ── APOE CARD ── */
                .pg-apoe-body { display: flex; flex-direction: column; gap: 1rem; }
                .pg-apoe-opts { display: flex; flex-direction: column; gap: 0.7rem; }
                .pg-apoe-opt {
                    display: flex; align-items: center; gap: 0.85rem;
                    background: #F8FAFC; border: 1.5px solid #F1F5F9;
                    border-radius: 14px; padding: 0.85rem 1rem;
                    cursor: pointer;
                    transition: border-color .2s, background .2s, box-shadow .2s;
                    text-align: left;
                }
                .pg-apoe-opt:hover { border-color: rgba(124,58,237,0.3); background: white; }
                .pg-apoe-active {
                    border-color: #7C3AED !important;
                    background: rgba(124,58,237,0.05) !important;
                    box-shadow: 0 0 0 3px rgba(124,58,237,0.1) !important;
                }
                .pg-apoe-check {
                    width: 28px; height: 28px; border-radius: 8px;
                    border: 2px solid #E2E8F0; flex-shrink: 0;
                    display: flex; align-items: center; justify-content: center;
                    color: #7C3AED; transition: border-color .2s;
                }
                .pg-apoe-active .pg-apoe-check { border-color: #7C3AED; background: rgba(124,58,237,0.1); }
                .pg-apoe-lbl {
                    font-family: 'Plus Jakarta Sans', sans-serif;
                    font-size: 0.85rem; font-weight: 800; color: #1E293B;
                }
                .pg-apoe-hint { font-size: 0.7rem; color: #94A3B8; font-weight: 500; margin-top: 0.15rem; }

                /* ── SUBMIT ── */
                .pg-error {
                    display: flex; align-items: flex-start; gap: 0.6rem;
                    background: #FEF2F2; border: 1px solid #FEE2E2;
                    border-radius: 12px; padding: 0.9rem 1.1rem;
                    color: #DC2626; font-size: 0.82rem; font-weight: 600;
                    width: 100%;
                    animation: shake .4s;
                    margin-bottom: 1rem;
                }
                @keyframes shake { 0%,100%{transform:translateX(0)} 25%{transform:translateX(-5px)} 75%{transform:translateX(5px)} }
                .pg-submit-row {
                    display: flex; gap: 1rem; align-items: center;
                    margin-bottom: 2rem;
                }
                .pg-submit {
                    flex: 1; height: 60px;
                    background: linear-gradient(135deg, #1E293B 0%, #0F172A 100%);
                    color: white; border: none; border-radius: 16px;
                    display: flex; align-items: center; justify-content: center; gap: 0.75rem;
                    font-family: 'Plus Jakarta Sans', sans-serif;
                    font-size: 1rem; font-weight: 800; letter-spacing: 0.02em;
                    cursor: pointer;
                    box-shadow: 0 6px 20px rgba(15,23,42,0.25);
                    transition: all .3s cubic-bezier(.16,1,.3,1);
                }
                .pg-submit:hover:not(:disabled) {
                    transform: translateY(-3px);
                    box-shadow: 0 14px 32px rgba(15,23,42,0.3);
                }
                .pg-submit:disabled { opacity: 0.7; cursor: not-allowed; }
                .pg-spin {
                    width: 18px; height: 18px;
                    border: 2.5px solid rgba(255,255,255,0.3);
                    border-top-color: white; border-radius: 50%;
                    animation: spin .7s linear infinite;
                }
                @keyframes spin { to { transform: rotate(360deg); } }
                .pg-reset {
                    height: 60px; padding: 0 1.75rem;
                    background: #F1F5F9; color: #64748B;
                    border: 1.5px solid #E2E8F0; border-radius: 16px;
                    display: flex; align-items: center; gap: 0.5rem;
                    font-family: 'Plus Jakarta Sans', sans-serif;
                    font-size: 0.875rem; font-weight: 700; cursor: pointer;
                    transition: all .2s; white-space: nowrap;
                }
                .pg-reset:hover { background: #E2E8F0; color: #1E293B; border-color: #CBD5E1; }

                /* ── PROGRESS ── */
                .pg-progress-area {
                    position: relative; z-index: 1;
                    width: 100%;
                    padding: 0 2rem;
                    margin: 1.5rem 0 0;
                }
                .pg-progress-track {
                    height: 5px; background: #F1F5F9;
                    border-radius: 3px; overflow: hidden; margin-bottom: 1rem;
                }
                .pg-progress-fill {
                    height: 100%; background: linear-gradient(90deg, #6366F1, #818CF8);
                    border-radius: 3px;
                    transition: width 0.5s cubic-bezier(.16,1,.3,1);
                }
                .pg-progress-steps {
                    display: flex; gap: 2rem; flex-wrap: wrap;
                }
                .pg-pstep {
                    display: flex; align-items: center; gap: 0.5rem;
                    font-size: 0.78rem; font-weight: 600; color: #CBD5E1;
                    transition: color .3s;
                }
                .pg-pstep.pg-active { color: #6366F1; }
                .pg-pstep.pg-done   { color: #10B981; }
                .pg-pstep-dot {
                    width: 8px; height: 8px; border-radius: 50%;
                    background: currentColor; flex-shrink: 0;
                }

                /* ════════════════════════════════
                   RESULTS
                ════════════════════════════════ */
                .pg-results {
                    position: relative; z-index: 1;
                    width: 100%;
                    padding: 0 2rem;
                    margin: 2.5rem 0 0;
                    display: flex; flex-direction: column; gap: 1.5rem;
                    animation: fadeUp .6s cubic-bezier(.16,1,.3,1);
                }
                @keyframes fadeUp { from { opacity: 0; transform: translateY(24px); } to { opacity: 1; transform: translateY(0); } }

                .pg-results-divider {
                    display: flex; align-items: center; gap: 0.75rem;
                    font-family: 'Plus Jakarta Sans', sans-serif;
                    font-size: 0.7rem; font-weight: 800; color: #94A3B8;
                    text-transform: uppercase; letter-spacing: 0.12em;
                }
                .pg-results-divider::before, .pg-results-divider::after {
                    content: ''; flex: 1; height: 1px; background: #F1F5F9;
                }

                /* Hero card */
                .pg-res-hero {
                    display: flex; align-items: stretch; gap: 1.25rem;
                    background: var(--sb); border: 1px solid rgba(0,0,0,0.06);
                    border-radius: 22px; padding: 2rem;
                    border-left: 4px solid var(--sc);
                    flex-wrap: wrap;
                }
                .pg-res-left { flex: 1; min-width: 260px; display: flex; flex-direction: column; gap: 0.75rem; }
                .pg-res-right { display: flex; align-items: center; justify-content: center; }

                .pg-res-conf {
                    display: inline-flex; align-items: center;
                    background: white; border: 1px solid rgba(0,0,0,0.08);
                    border-radius: 8px; padding: 0.3rem 0.75rem;
                    font-size: 0.68rem; font-weight: 800; color: #64748B;
                    text-transform: uppercase; letter-spacing: 0.1em;
                    font-family: 'Plus Jakarta Sans', sans-serif;
                    width: fit-content;
                }
                .pg-res-stage {
                    font-family: 'Plus Jakarta Sans', sans-serif;
                    font-size: 2.4rem; font-weight: 900;
                    letter-spacing: -0.04em; margin: 0; line-height: 1.1;
                }
                .pg-res-arccat { display: flex; align-items: center; gap: 0.75rem; }
                .pg-arccat-pill {
                    padding: 0.3rem 0.85rem; border-radius: 100px;
                    font-size: 0.68rem; font-weight: 800;
                    text-transform: uppercase; letter-spacing: 0.1em;
                    font-family: 'Plus Jakarta Sans', sans-serif;
                }
                .pg-arccat-date {
                    font-size: 0.72rem; color: #94A3B8; font-weight: 600;
                }
                .pg-conf-bar-wrap {
                    display: flex; align-items: center; gap: 0.75rem;
                    margin-top: 0.25rem;
                }
                .pg-conf-bar-bg {
                    flex: 1; height: 8px; background: rgba(255,255,255,0.7);
                    border-radius: 4px; overflow: hidden;
                }
                .pg-conf-bar-fill {
                    height: 100%; border-radius: 4px;
                    transition: width 1.2s cubic-bezier(.16,1,.3,1);
                }
                .pg-conf-num {
                    font-family: 'Plus Jakarta Sans', sans-serif;
                    font-size: 1rem; font-weight: 900; min-width: 3.5rem; text-align: right;
                }

                /* Gauge */
                .pg-gauge-card {
                    background: white; border: 1px solid rgba(0,0,0,0.06);
                    border-radius: 18px; padding: 1.5rem;
                    text-align: center; min-width: 220px;
                    box-shadow: 0 8px 24px rgba(0,0,0,0.06);
                }
                .pg-gauge-label {
                    font-size: 0.65rem; font-weight: 800; color: #94A3B8;
                    text-transform: uppercase; letter-spacing: 0.1em; margin-bottom: 0.75rem;
                    font-family: 'Plus Jakarta Sans', sans-serif;
                }
                .pg-gauge-center {
                    position: absolute; top: 58%; left: 50%;
                    transform: translate(-50%, -50%);
                    text-align: center;
                }
                .pg-gauge-val {
                    display: block;
                    font-family: 'Plus Jakarta Sans', sans-serif;
                    font-size: 2.2rem; font-weight: 900; line-height: 1; letter-spacing: -0.05em;
                }
                .pg-gauge-lbl {
                    display: block; font-size: 0.6rem; font-weight: 700;
                    color: #94A3B8; text-transform: uppercase; letter-spacing: 0.12em; margin-top: 0.15rem;
                    font-family: 'Plus Jakarta Sans', sans-serif;
                }

                /* Section */
                .pg-res-section {
                    background: white; border: 1px solid rgba(99,102,241,0.08);
                    border-radius: 18px; padding: 1.5rem;
                    box-shadow: 0 2px 8px rgba(0,0,0,0.02);
                    display: flex; flex-direction: column; gap: 1rem;
                }
                .pg-res-sec-title {
                    display: flex; align-items: center; gap: 0.5rem;
                    font-size: 0.67rem; font-weight: 800; color: #64748B;
                    text-transform: uppercase; letter-spacing: 0.1em;
                    font-family: 'Plus Jakarta Sans', sans-serif;
                }
                .pg-interpretation {
                    font-size: 0.9rem; color: #475569; line-height: 1.75;
                    font-style: italic; margin: 0;
                    background: #F8FAFF;
                    border: 1px solid rgba(99,102,241,0.1);
                    border-left: 4px solid #C7D2FE;
                    border-radius: 10px; padding: 1rem 1.25rem;
                }

                /* Biomarker value grid */
                .pg-bio-vals {
                    display: grid; grid-template-columns: repeat(4, 1fr); gap: 0.85rem;
                }
                @media (max-width: 700px) { .pg-bio-vals { grid-template-columns: 1fr 1fr; } }
                .pg-bio-val-card {
                    background: #FAFBFF;
                    border: 1px solid rgba(0,0,0,0.06); border-radius: 14px;
                    padding: 1rem; position: relative; overflow: hidden;
                }
                .pg-bio-val-card::before {
                    content: ''; position: absolute; left: 0; top: 0; bottom: 0; width: 3px;
                    background: var(--bc);
                }
                .pg-bvc-top {
                    display: flex; align-items: center; gap: 0.4rem; margin-bottom: 0.35rem;
                }
                .pg-bvc-dot {
                    width: 7px; height: 7px; border-radius: 50%;
                    background: var(--bc); box-shadow: 0 0 6px var(--bc);
                }
                .pg-bvc-lbl {
                    font-size: 0.65rem; font-weight: 800; color: #94A3B8;
                    text-transform: uppercase; letter-spacing: 0.08em;
                    font-family: 'Plus Jakarta Sans', sans-serif;
                }
                .pg-bvc-val {
                    font-family: 'Plus Jakarta Sans', sans-serif;
                    font-size: 1.5rem; font-weight: 900; color: #0F172A;
                    letter-spacing: -0.04em; margin-bottom: 0.15rem;
                }
                .pg-bvc-unit { font-size: 0.62rem; color: #CBD5E1; font-weight: 600; }

                /* Recs */
                .pg-recs { display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 0.75rem; }
                .pg-rec {
                    display: flex; align-items: flex-start; gap: 0.75rem;
                    background: #FAFBFF; border: 1px solid rgba(0,0,0,0.05);
                    border-radius: 12px; padding: 0.9rem 1rem;
                    transition: border-color .2s, box-shadow .2s;
                }
                .pg-rec:hover { border-color: color-mix(in srgb, var(--sc) 30%, transparent); box-shadow: 0 4px 12px rgba(0,0,0,0.04); }
                .pg-rec-num {
                    width: 24px; height: 24px; border-radius: 7px;
                    background: color-mix(in srgb, var(--sc) 12%, white);
                    color: var(--sc);
                    font-size: 0.68rem; font-weight: 900;
                    display: flex; align-items: center; justify-content: center;
                    flex-shrink: 0; border: 1px solid color-mix(in srgb, var(--sc) 20%, transparent);
                    font-family: 'Plus Jakarta Sans', sans-serif;
                }
                .pg-rec-text {
                    font-size: 0.8rem; color: #475569; font-weight: 600; line-height: 1.55; margin: 0;
                }

                /* Actions */
                .pg-res-actions {
                    display: flex; gap: 1rem; flex-wrap: wrap;
                    padding-top: 0.5rem;
                }
                .pg-action-primary {
                    display: flex; align-items: center; gap: 0.6rem;
                    background: linear-gradient(135deg, #6366F1, #4F46E5);
                    color: white; border: none; border-radius: 14px;
                    padding: 1rem 2rem;
                    font-family: 'Plus Jakarta Sans', sans-serif;
                    font-size: 0.875rem; font-weight: 800; cursor: pointer;
                    box-shadow: 0 6px 20px rgba(99,102,241,0.3);
                    transition: all .25s;
                }
                .pg-action-primary:hover { transform: translateY(-2px); box-shadow: 0 10px 28px rgba(99,102,241,0.4); }
                .pg-action-ghost {
                    display: flex; align-items: center; gap: 0.6rem;
                    background: #F1F5F9; color: #64748B;
                    border: 1.5px solid #E2E8F0; border-radius: 14px;
                    padding: 1rem 1.5rem;
                    font-family: 'Plus Jakarta Sans', sans-serif;
                    font-size: 0.875rem; font-weight: 700; cursor: pointer;
                    transition: all .2s;
                }
                .pg-action-ghost:hover { background: #E2E8F0; color: #1E293B; }
            `}</style>
        </div>
    );
}
