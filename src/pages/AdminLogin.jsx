import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock, ShieldCheck, ArrowRight, AlertCircle } from 'lucide-react';
import './AdminLogin.css';

const AdminLogin = () => {
    const navigate = useNavigate();
    const [credentials, setCredentials] = useState({ username: '', password: '' });
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    const handleLogin = (e) => {
        e.preventDefault();
        setIsLoading(true);
        setError('');

        // Using your specific credentials
        if (credentials.username === 'admin' && credentials.password === 'Admin@123') {
            setTimeout(() => {
                sessionStorage.setItem('isAdminAuthenticated', 'true');
                navigate('/admin');
            }, 800);
        } else {
            setTimeout(() => {
                setError('Invalid administrative credentials. Access denied.');
                setIsLoading(false);
            }, 500);
        }
    };

    return (
        <div className="admin-login-container">
            <div className="admin-login-card glass-panel animate-fade-in">
                <div className="login-header">
                    <div className="shield-icon">
                        <ShieldCheck size={40} />
                    </div>
                    <h1>Administrative Access</h1>
                    <p>Enter your system credentials to access student analytics.</p>
                </div>

                <form onSubmit={handleLogin} className="login-form">
                    <div className="form-group">
                        <label>Username</label>
                        <input 
                            type="text" 
                            placeholder="admin"
                            value={credentials.username}
                            onChange={(e) => setCredentials({...credentials, username: e.target.value})}
                            required
                        />
                    </div>
                    <div className="form-group">
                        <label>Password</label>
                        <div className="password-input-wrapper">
                            <Lock size={16} className="input-icon" />
                            <input 
                                type="password" 
                                placeholder="••••••••"
                                value={credentials.password}
                                onChange={(e) => setCredentials({...credentials, password: e.target.value})}
                                required
                            />
                        </div>
                    </div>

                    {error && (
                        <div className="error-message animate-shake">
                            <AlertCircle size={16} />
                            <span>{error}</span>
                        </div>
                    )}

                    <button type="submit" className="btn btn-primary btn-block" disabled={isLoading}>
                        {isLoading ? <div className="spinner-small"></div> : (
                            <>Authenticate Access <ArrowRight size={18} /></>
                        )}
                    </button>
                </form>

                <div className="login-footer">
                    <button className="btn-link" onClick={() => navigate('/')}>Return to Homepage</button>
                </div>
            </div>
            
            <div className="admin-login-background">
                <div className="glow-1"></div>
                <div className="glow-2"></div>
            </div>
        </div>
    );
};

export default AdminLogin;
