import { AppAuthProvider } from './auth-wrapper';
import Home from './Home';
import './App.css';

// OIDC Authority URL from environment (e.g., https://authentik.example.com/application/o/my-app/)
const authority = import.meta.env.VITE_AUTHORITY;

// Extract base OIDC URL (remove trailing app slug for shared endpoints)
// e.g., https://authentik.example.com/application/o/my-app/ -> https://authentik.example.com/application/o/
const getOidcBaseUrl = (authorityUrl: string) => {
    const match = authorityUrl.match(/^(https?:\/\/[^/]+\/application\/o\/)/);
    return match ? match[1] : authorityUrl;
};

const oidcBaseUrl = authority ? getOidcBaseUrl(authority) : '';

const oidcConfig = {
    authority: authority,
    client_id: import.meta.env.VITE_CLIENT_ID,
    redirect_uri: window.location.origin,
    scope: 'openid profile email',
    response_type: 'code',
    // Manual metadata to use proxied endpoints (avoids CORS)
    metadata: authority ? {
        issuer: authority,
        authorization_endpoint: `${oidcBaseUrl}authorize/`,
        token_endpoint: `${window.location.origin}/oidc/token/`,
        userinfo_endpoint: `${window.location.origin}/oidc/userinfo/`,
        end_session_endpoint: `${authority}end-session/`,
        jwks_uri: `${window.location.origin}/oidc/${authority.split('/').slice(-2, -1)[0]}/jwks/`,
    } : undefined,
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
