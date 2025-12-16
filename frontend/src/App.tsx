import { AppAuthProvider } from './auth-wrapper';
import Home from './Home';
import './App.css';

const oidcConfig = {
    authority: import.meta.env.VITE_AUTHORITY || 'https://authentik.company.com/application/o/cycletracker/',
    client_id: import.meta.env.VITE_CLIENT_ID || 'cycletracker-client',
    redirect_uri: window.location.origin,
    scope: 'openid profile email',
    response_type: 'code', // Authorization Code Flow with PKCE
    onSigninCallback: () => {
        window.history.replaceState({}, document.title, window.location.pathname);
    }
};

function App() {
    return (
        <AppAuthProvider {...oidcConfig}>
            <Home />
        </AppAuthProvider>
    );
}

export default App;
