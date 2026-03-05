import React, { useEffect, useState } from "react";

/**
 * AuthProvider enforces authentication by checking 'identity' in localStorage.
 * It follows the Saman Auth Skill.
 */
export default function AuthProvider({ children }: { children: React.ReactNode }) {
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        // 1. Bypass Localhost for development
        if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
            // For localhost, we might want to mock an identity if it doesn't exist
            const mockIdentity = {
                token: "dev-token",
                user: { cedula: "1113783425", nombre: "Usuario Desarrollo" }
            };
            if (!localStorage.getItem("identity")) {
                localStorage.setItem("identity", JSON.stringify(mockIdentity));
            }
            setIsAuthenticated(true);
            setIsLoading(false);
            return;
        }

        // 2. Check Identity in shared localStorage (Saman SSO)
        try {
            const identityStr = localStorage.getItem("identity");
            if (!identityStr) throw new Error("No identity found");

            const identity = JSON.parse(identityStr);
            if (!identity?.token) throw new Error("No valid token");

            setIsAuthenticated(true);
        } catch (e) {
            console.error("Auth check failed:", e);
            // Redirect to Saman login if authentication fails
            window.location.href = "https://saman.lafortuna.com.co";
        } finally {
            setIsLoading(false);
        }
    }, []);

    if (isLoading) {
        return (
            <div style={{
                height: '100vh',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: '#002147',
                color: '#ffcc00',
                fontFamily: 'Inter, sans-serif'
            }}>
                <div style={{ textAlign: 'center' }}>
                    <div className="loading-spinner" style={{ margin: '0 auto 1rem' }}></div>
                    <p>Verificando sesión en Saman...</p>
                </div>
            </div>
        );
    }

    if (!isAuthenticated) return null;

    return <>{children}</>;
}
