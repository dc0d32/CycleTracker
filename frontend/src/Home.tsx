import { useEffect, useState, useCallback } from 'react';
import { useAppAuth } from './auth-wrapper';
import Calendar from 'react-calendar';
import 'react-calendar/dist/Calendar.css';
import { format } from 'date-fns';
import { fetchEntries, fetchPredictions, upsertEntry, FlowVolume, type CycleEntry } from './api';

const Home = () => {
    const auth = useAppAuth();
    const [entries, setEntries] = useState<CycleEntry[]>([]);
    const [predictions, setPredictions] = useState<string[]>([]);
    const [selectedDate, setSelectedDate] = useState<Date | null>(null);
    const [loading, setLoading] = useState(false);
    const [connectionError, setConnectionError] = useState(false);
    const [saveError, setSaveError] = useState(false);
    const [darkMode, setDarkMode] = useState(() => {
        const saved = localStorage.getItem('darkMode');
        return saved ? JSON.parse(saved) : false;
    });

    // Apply dark mode class to body
    useEffect(() => {
        document.body.classList.toggle('dark-mode', darkMode);
        localStorage.setItem('darkMode', JSON.stringify(darkMode));
    }, [darkMode]);

    // Form state
    const [flow, setFlow] = useState<FlowVolume>(FlowVolume.None);
    const [notes, setNotes] = useState('');

    const loadData = useCallback(async () => {
        if (!auth.user) return;
        setLoading(true);
        setConnectionError(false);
        try {
            const [fetchedEntries, fetchedPredictions] = await Promise.all([
                fetchEntries(auth.user),
                fetchPredictions(auth.user)
            ]);
            setEntries(fetchedEntries);
            setPredictions(fetchedPredictions);
        } catch (err) {
            console.error(err);
            setConnectionError(true);
        } finally {
            setLoading(false);
        }
    }, [auth.user]);

    useEffect(() => {
        if (auth.isAuthenticated && auth.user) {
            loadData();
        }
    }, [auth.isAuthenticated, auth.user, loadData]);

    const handleDateClick = (date: Date) => {
        setSelectedDate(date);
        const dateStr = format(date, 'yyyy-MM-dd');
        const entry = entries.find(e => e.date === dateStr);
        if (entry) {
            setFlow(entry.flow);
            setNotes(entry.notes || '');
        } else {
            setFlow(FlowVolume.None);
            setNotes('');
        }
    };

    const handleSave = async () => {
        if (!auth.user || !selectedDate) return;
        const dateStr = format(selectedDate, 'yyyy-MM-dd');
        
        const entry: CycleEntry = {
            date: dateStr,
            flow: flow,
            notes: notes
        };

        try {
            await upsertEntry(auth.user, entry);
            await loadData(); // Reload to get updated predictions
            setSelectedDate(null); // Close form
        } catch (err) {
            console.error(err);
            setSaveError(true);
        }
    };

    const tileClassName = ({ date, view }: { date: Date, view: string }) => {
        if (view === 'month') {
            const dateStr = format(date, 'yyyy-MM-dd');
            const entry = entries.find(e => e.date === dateStr);
            if (entry && entry.flow > FlowVolume.None) {
                return `flow-day flow-${entry.flow}`;
            }
            if (predictions.includes(dateStr)) {
                return 'prediction-day';
            }
        }
        return null;
    };

    if (auth.isLoading || loading) {
        return <div className="loading-container">Loading...</div>;
    }

    if (!auth.isAuthenticated) {
        return (
            <div className="login-container">
                <h1>Cycle Tracker</h1>
                <button onClick={() => auth.signinRedirect()}>Log in</button>
            </div>
        );
    }

    if (connectionError) {
        return (
            <div className="error-container">
                <h1>Cycle Tracker</h1>
                <div className="error-message">
                    <span className="error-icon">⚠️</span>
                    <p>Unable to connect to the server</p>
                    <button onClick={() => loadData()}>Try Again</button>
                </div>
            </div>
        );
    }

    const nextPeriod = predictions.length > 0 ? predictions[0] : 'Unknown';
    const userName = auth.user?.profile?.name || auth.user?.profile?.email || 'User';

    return (
        <div className="container">
            <header className="header-bar">
                <h1>Cycle Tracker</h1>
                <div className="header-actions">
                    <span className="user-name">{userName}</span>
                    <button 
                        className="icon-button" 
                        onClick={() => setDarkMode(!darkMode)}
                        title={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
                    >
                        {darkMode ? '☀️' : '🌙'}
                    </button>
                    <button className="logout-button" onClick={() => auth.removeUser()}>Log out</button>
                </div>
            </header>
            
            <div className="prediction-banner">
                Next predicted period: <strong>{nextPeriod}</strong>
            </div>

            <main>
                <div className="calendar-wrapper">
                    <Calendar 
                        onClickDay={handleDateClick}
                        tileClassName={tileClassName}
                    />
                </div>

                {selectedDate && (
                    <div className="modal-overlay" onClick={() => setSelectedDate(null)}>
                        <div className="modal" onClick={e => e.stopPropagation()}>
                            <h3>Edit {format(selectedDate, 'MMM d, yyyy')}</h3>
                            
                            <div className="form-group">
                                <label>Flow:</label>
                                <div className="flow-options">
                                    {[
                                        { val: FlowVolume.None, label: 'None' },
                                        { val: FlowVolume.Spotting, label: 'Spotting' },
                                        { val: FlowVolume.Light, label: 'Light' },
                                        { val: FlowVolume.Regular, label: 'Regular' },
                                        { val: FlowVolume.Heavy, label: 'Heavy' }
                                    ].map(opt => (
                                        <button 
                                            key={opt.val}
                                            className={flow === opt.val ? 'selected' : ''}
                                            onClick={() => setFlow(opt.val)}
                                        >
                                            {opt.label}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div className="form-group">
                                <label>Notes:</label>
                                <textarea 
                                    value={notes} 
                                    onChange={e => setNotes(e.target.value)} 
                                />
                            </div>

                            <div className="actions">
                                <button onClick={handleSave}>Save</button>
                                <button onClick={() => setSelectedDate(null)}>Cancel</button>
                            </div>
                        </div>
                    </div>
                )}

                {saveError && (
                    <div className="modal-overlay" onClick={() => setSaveError(false)}>
                        <div className="modal error-dialog" onClick={e => e.stopPropagation()}>
                            <div className="error-dialog-icon">✕</div>
                            <h3>Failed to Save</h3>
                            <p>Unable to save your entry. Please check your connection and try again.</p>
                            <div className="actions">
                                <button onClick={() => setSaveError(false)}>Dismiss</button>
                            </div>
                        </div>
                    </div>
                )}
            </main>
        </div>
    );
};

export default Home;
