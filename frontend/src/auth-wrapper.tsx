import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import { AuthProvider as OidcProvider, useAuth as useOidcAuth, type AuthProviderProps } from 'react-oidc-context';
import { User } from 'oidc-client-ts';

// Define the shape of the auth context we expose
export interface AuthContextType {
    user: User | null | undefined;
    isAuthenticated: boolean;
    isLoading: boolean;
    signinRedirect: () => Promise<void>;
    removeUser: () => Promise<void>;
}

const UnifiedAuthContext = createContext<AuthContextType | null>(null);

const MockAuthProvider = ({ children }: { children: ReactNode }) => {
    const [user, setUser] = useState<User | null>(null);
    const [isAuthenticated, setIsAuthenticated] = useState(false);

    const mockUser = {
        access_token: "mock_token",
        profile: {
            sub: "test-user-id",
            name: "Test User",
            email: "test@example.com"
        }
    } as unknown as User;

    useEffect(() => {
        // Auto-login on mount
        setUser(mockUser);
        setIsAuthenticated(true);
    }, []);

    const value: AuthContextType = {
        user,
        isAuthenticated,
        isLoading: false,
        signinRedirect: async () => { 
            setUser(mockUser);
            setIsAuthenticated(true);
        },
        removeUser: async () => { 
            setUser(null); 
            setIsAuthenticated(false); 
        }
    };

    return <UnifiedAuthContext.Provider value={value}>{children}</UnifiedAuthContext.Provider>;
};

const OidcBridge = ({ children }: { children: ReactNode }) => {
    const auth = useOidcAuth();
    
    // Map OIDC auth to our unified shape
    const value: AuthContextType = {
        user: auth.user,
        isAuthenticated: auth.isAuthenticated,
        isLoading: auth.isLoading,
        signinRedirect: () => auth.signinRedirect(),
        removeUser: () => auth.removeUser()
    };

    return <UnifiedAuthContext.Provider value={value}>{children}</UnifiedAuthContext.Provider>;
};

// Wrapper component that decides which provider to use
export const AppAuthProvider = (props: AuthProviderProps & { children: ReactNode }) => {
    const useMock = import.meta.env.VITE_USE_MOCK_AUTH === 'true';

    if (useMock) {
        return <MockAuthProvider>{props.children}</MockAuthProvider>;
    }

    return (
        <OidcProvider {...props}>
            <OidcBridge>
                {props.children}
            </OidcBridge>
        </OidcProvider>
    );
};

// Hook that uses the unified context
export const useAppAuth = (): AuthContextType => {
    const context = useContext(UnifiedAuthContext);
    if (!context) throw new Error("UnifiedAuthContext not found. Wrap your app in AppAuthProvider.");
    return context;
};
