"use client";
import React from "react";
import { Settings, Lock, Database, Zap, Globe, Cloud } from "lucide-react";

interface SettingsMockupProps {
    activeSection: "general" | "auth" | "storage" | "ratelimit" | "cors" | "autoscaling";
}

export const SettingsMockup: React.FC<SettingsMockupProps> = ({ activeSection }) => {
    const menuItems = [
        { id: "general", label: "General", icon: Settings },
        { id: "auth", label: "Authentication", icon: Lock },
        { id: "storage", label: "Storage", icon: Database },
        { id: "ratelimit", label: "Rate Limiting", icon: Zap },
        { id: "cors", label: "CORS", icon: Globe },
        { id: "autoscaling", label: "Cloud & Autoscaling", icon: Cloud },
    ];

    const renderContent = () => {
        switch (activeSection) {
            case "general":
                return (
                    <div className="space-y-6 animate-in fade-in duration-500">
                        <div className="border-b border-border pb-4">
                            <h3 className="text-lg font-semibold text-primary-text">Environment Setup</h3>
                            <p className="text-sm text-secondary-text">Configure your runtime environment.</p>
                        </div>
                        <div className="space-y-4">
                            <div>
                                <label className="block text-xs font-semibold uppercase text-secondary-text mb-1.5">Runtime Environment</label>
                                <div className="w-full p-2.5 bg-background border border-border rounded-lg text-sm text-primary-text flex justify-between items-center">
                                    <span>Node.js v18</span>
                                    <span className="text-xs text-secondary-text">▼</span>
                                </div>
                            </div>
                        </div>
                    </div>
                );
            case "auth":
                return (
                    <div className="space-y-6 animate-in fade-in duration-500">
                        <div className="border-b border-border pb-4">
                            <h3 className="text-lg font-semibold text-primary-text">User Authentication</h3>
                            <p className="text-sm text-secondary-text">Manage user access and identity providers.</p>
                        </div>
                        <div className="space-y-4">
                            <div className="flex items-center justify-between p-3 bg-background border border-border rounded-lg">
                                <div>
                                    <div className="text-sm font-medium text-primary-text">Enable User Authentication</div>
                                    <div className="text-xs text-secondary-text">Allow users to sign up and log in.</div>
                                </div>
                                <div className="w-10 h-5 bg-primary rounded-full relative cursor-pointer">
                                    <div className="absolute right-1 top-1 w-3 h-3 bg-white rounded-full shadow-sm" />
                                </div>
                            </div>

                            <div className="pl-4 border-l-2 border-primary/20 space-y-3">
                                <h4 className="text-xs font-semibold uppercase text-secondary-text">Providers</h4>
                                <div className="flex items-center justify-between">
                                    <span className="text-sm text-primary-text">Email/Password</span>
                                    <div className="w-8 h-4 bg-primary rounded-full relative"><div className="absolute right-0.5 top-0.5 w-3 h-3 bg-white rounded-full" /></div>
                                </div>
                                <div className="flex items-center justify-between">
                                    <span className="text-sm text-primary-text">Google SSO</span>
                                    <div className="w-8 h-4 bg-border rounded-full relative"><div className="absolute left-0.5 top-0.5 w-3 h-3 bg-white rounded-full" /></div>
                                </div>
                            </div>
                        </div>
                    </div>
                );
            case "storage":
                return (
                    <div className="space-y-6 animate-in fade-in duration-500">
                        <div className="border-b border-border pb-4">
                            <h3 className="text-lg font-semibold text-primary-text">Data & File Storage</h3>
                            <p className="text-sm text-secondary-text">Configure database and object storage.</p>
                        </div>
                        <div className="space-y-4">
                            <div>
                                <label className="block text-xs font-semibold uppercase text-secondary-text mb-1.5">Primary Database</label>
                                <div className="w-full p-2.5 bg-background border border-border rounded-lg text-sm text-primary-text">
                                    MongoDB Atlas
                                </div>
                            </div>
                            <div className="flex items-center justify-between p-3 bg-background border border-border rounded-lg">
                                <div>
                                    <div className="text-sm font-medium text-primary-text">Enable File Storage</div>
                                </div>
                                <div className="w-10 h-5 bg-primary rounded-full relative">
                                    <div className="absolute right-1 top-1 w-3 h-3 bg-white rounded-full" />
                                </div>
                            </div>
                            <div className="pl-4 border-l-2 border-primary/20">
                                <label className="block text-xs font-semibold uppercase text-secondary-text mb-1.5">Storage Bucket</label>
                                <div className="w-full p-2.5 bg-background border border-border rounded-lg text-sm text-primary-text">
                                    AWS S3
                                </div>
                            </div>
                        </div>
                    </div>
                );
            case "ratelimit":
                return (
                    <div className="space-y-6 animate-in fade-in duration-500">
                        <div className="border-b border-border pb-4">
                            <h3 className="text-lg font-semibold text-primary-text">API Rate Limiting</h3>
                            <p className="text-sm text-secondary-text">Protect your API from abuse.</p>
                        </div>
                        <div className="space-y-4">
                            <div className="flex items-center justify-between p-3 bg-background border border-border rounded-lg">
                                <div>
                                    <div className="text-sm font-medium text-primary-text">Global Rate Limiter</div>
                                </div>
                                <div className="w-10 h-5 bg-primary rounded-full relative">
                                    <div className="absolute right-1 top-1 w-3 h-3 bg-white rounded-full" />
                                </div>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-semibold uppercase text-secondary-text mb-1.5">Window (ms)</label>
                                    <div className="p-2 bg-background border border-border rounded text-sm">900000</div>
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold uppercase text-secondary-text mb-1.5">Max Requests</label>
                                    <div className="p-2 bg-background border border-border rounded text-sm">100</div>
                                </div>
                            </div>
                        </div>
                    </div>
                );
            case "cors":
                return (
                    <div className="space-y-6 animate-in fade-in duration-500">
                        <div className="border-b border-border pb-4">
                            <h3 className="text-lg font-semibold text-primary-text">CORS Policy</h3>
                            <p className="text-sm text-secondary-text">Manage cross-origin resource sharing.</p>
                        </div>
                        <div className="space-y-4">
                            <div>
                                <label className="block text-xs font-semibold uppercase text-secondary-text mb-1.5">Allowed Origins</label>
                                <div className="p-2 bg-background border border-border rounded text-sm text-primary-text font-mono">https://myapp.com, http://localhost:3000</div>
                            </div>
                            <div>
                                <label className="block text-xs font-semibold uppercase text-secondary-text mb-1.5">Allowed Methods</label>
                                <div className="flex gap-2">
                                    {['GET', 'POST', 'PUT', 'DELETE'].map(m => (
                                        <span key={m} className="px-2 py-1 bg-primary/10 text-primary text-xs rounded font-medium">{m}</span>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>
                );
            case "autoscaling":
                return (
                    <div className="space-y-6 animate-in fade-in duration-500">
                        <div className="border-b border-border pb-4">
                            <h3 className="text-lg font-semibold text-primary-text">Cloud & Autoscaling</h3>
                            <p className="text-sm text-secondary-text">Scale your infrastructure automatically.</p>
                        </div>
                        <div className="space-y-4">
                            <div className="flex items-center justify-between p-3 bg-background border border-border rounded-lg">
                                <span className="text-sm font-medium text-primary-text">Enable Autoscaling</span>
                                <div className="w-10 h-5 bg-primary rounded-full relative"><div className="absolute right-1 top-1 w-3 h-3 bg-white rounded-full" /></div>
                            </div>
                            <div>
                                <label className="block text-xs font-semibold uppercase text-secondary-text mb-1.5">Cloud Provider</label>
                                <div className="w-full p-2.5 bg-background border border-border rounded-lg text-sm text-primary-text flex items-center gap-2">
                                    <Cloud className="w-4 h-4" /> AWS (Amazon Web Services)
                                </div>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-semibold uppercase text-secondary-text mb-1.5">Min Instances</label>
                                    <div className="p-2 bg-background border border-border rounded text-sm">2</div>
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold uppercase text-secondary-text mb-1.5">Max Instances</label>
                                    <div className="p-2 bg-background border border-border rounded text-sm">10</div>
                                </div>
                            </div>
                        </div>
                    </div>
                );
        }
    };

    return (
        <div className="w-full max-w-3xl mx-auto bg-surface rounded-xl border border-border shadow-2xl overflow-hidden flex h-[400px]">
            {/* Sidebar */}
            <div className="w-1/3 bg-background/50 border-r border-border p-3 space-y-1">
                <div className="px-3 py-2 mb-2">
                    <div className="text-xs font-bold text-secondary-text uppercase tracking-wider">Settings</div>
                </div>
                {menuItems.map((item) => (
                    <div
                        key={item.id}
                        className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${activeSection === item.id
                                ? "bg-primary/10 text-primary"
                                : "text-secondary-text opacity-60"
                            }`}
                    >
                        <item.icon className="w-4 h-4" />
                        {item.label}
                    </div>
                ))}
            </div>

            {/* Content */}
            <div className="flex-1 p-8 bg-surface overflow-y-auto custom-scrollbar">
                {renderContent()}
            </div>
        </div>
    );
};
