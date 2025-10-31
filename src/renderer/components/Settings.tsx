// @ts-nocheck
import React, { useState } from 'react';
import './Settings.css';

const Settings = () => {
    const [theme, setTheme] = useState('dark');
    const [syncEnabled, setSyncEnabled] = useState(false);
    const [vaultPath, setVaultPath] = useState('');

    const handleThemeChange = (event) => {
        setTheme(event.target.value);
    };

    const toggleSync = () => {
        setSyncEnabled(prev => !prev);
    };

    const handleVaultPathChange = (event) => {
        setVaultPath(event.target.value);
    };

    const saveSettings = () => {
        // Logic to save settings (e.g., to local storage or a config file)
        console.log('Settings saved:', { theme, syncEnabled, vaultPath });
    };

    return (
        <aside className="settings">
            <h2>Settings</h2>
            <div className="form-row">
                <label htmlFor="theme">Theme:</label>
                <select id="theme" value={theme} onChange={handleThemeChange}>
                    <option value="dark">Dark (Purple)</option>
                    <option value="light">Light</option>
                </select>
            </div>
            <div className="form-row" style={{ alignItems: 'center' }}>
                <label>Google Drive:</label>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div className={`toggle ${syncEnabled ? 'on' : ''}`} onClick={toggleSync}>
                        <div className="knob"></div>
                    </div>
                    <div className="small-muted">{syncEnabled ? 'Enabled' : 'Disabled'}</div>
                </div>
            </div>
            <div className="form-row">
                <label htmlFor="vaultPath">Vault Path:</label>
                <input
                    type="text"
                    id="vaultPath"
                    value={vaultPath}
                    onChange={handleVaultPathChange}
                />
            </div>
            <button className="button save-btn" onClick={saveSettings}>Save Settings</button>
        </aside>
    );
};

export default Settings;