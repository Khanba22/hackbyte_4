"use client"

import React, { useState } from 'react';
import { Database, Play, Copy, Check, AlertCircle, Loader2, ChevronDown, ChevronUp, List } from 'lucide-react';
import Sidebar from '@/components/SideBar';
import Protected from '@/components/Protected';

interface ExtractionResult {
    success: boolean;
    classification?: any;
    rawSchema?: any;
    adaptedSchema?: any;
    metadata?: any;
    error?: string;
    details?: string;
}

interface DatabaseInfo {
    name: string;
    sizeOnDisk?: number;
    empty?: boolean;
    type?: string;
}

const DatabaseTestPage = () => {
    const [connectionString, setConnectionString] = useState('');
    const [sampleSize, setSampleSize] = useState('100');
    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState<ExtractionResult | null>(null);
    const [copiedSection, setCopiedSection] = useState<string | null>(null);

    // Database selection state
    const [availableDatabases, setAvailableDatabases] = useState<DatabaseInfo[]>([]);
    const [selectedDatabase, setSelectedDatabase] = useState<string | null>(null);
    const [showDatabaseSelector, setShowDatabaseSelector] = useState(false);
    const [listingDatabases, setListingDatabases] = useState(false);

    const [expandedSections, setExpandedSections] = useState({
        classification: true,
        rawSchema: false,
        adaptedSchema: true,
        metadata: false
    });

    const handleListDatabases = async () => {
        if (!connectionString.trim()) {
            setResult({
                success: false,
                error: 'Please enter a connection string'
            });
            return;
        }

        setListingDatabases(true);
        setResult(null);
        setAvailableDatabases([]);
        setSelectedDatabase(null);
        setShowDatabaseSelector(false);

        try {
            const response = await fetch('/api/database/list', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    connectionString
                }),
            });

            const data = await response.json();

            if (!response.ok) {
                setResult({
                    success: false,
                    error: data.error || 'Failed to list databases',
                    details: data.details
                });
                return;
            }

            if (data.requiresSelection && data.databases.length > 1) {
                // Multiple databases found - show selector
                setAvailableDatabases(data.databases);
                setShowDatabaseSelector(true);
                setResult({
                    success: true,
                    classification: data.classification,
                    metadata: {
                        message: `Found ${data.databases.length} databases. Please select one to extract.`,
                        databases: data.databases
                    }
                });
            } else {
                // Single database or no selection needed - proceed directly
                await handleExtract(null);
            }
        } catch (error: any) {
            setResult({
                success: false,
                error: 'Failed to connect to API',
                details: error.message
            });
        } finally {
            setListingDatabases(false);
        }
    };

    const handleExtract = async (dbName: string | null = selectedDatabase) => {
        if (!connectionString.trim()) {
            setResult({
                success: false,
                error: 'Please enter a connection string'
            });
            return;
        }

        setLoading(true);
        setResult(null);

        try {
            const response = await fetch('/api/database/extract', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    connectionString,
                    sampleSize: sampleSize ? parseInt(sampleSize) : undefined,
                    selectedDatabase: dbName || undefined
                }),
            });

            const data = await response.json();
            setResult(data);

            // Hide selector after successful extraction
            if (data.success) {
                setShowDatabaseSelector(false);
            }
        } catch (error: any) {
            setResult({
                success: false,
                error: 'Failed to connect to API',
                details: error.message
            });
        } finally {
            setLoading(false);
        }
    };

    const handleDatabaseSelect = (dbName: string) => {
        setSelectedDatabase(dbName);
        handleExtract(dbName);
    };

    const handleCopy = (text: string, sectionKey: string) => {
        navigator.clipboard.writeText(text);
        setCopiedSection(sectionKey);
        setTimeout(() => setCopiedSection(null), 2000);
    };

    const toggleSection = (section: keyof typeof expandedSections) => {
        setExpandedSections(prev => ({
            ...prev,
            [section]: !prev[section]
        }));
    };

    const formatBytes = (bytes: number) => {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
    };

    const renderJsonSection = (title: string, data: any, sectionKey: keyof typeof expandedSections) => {
        if (!data) return null;

        const isExpanded = expandedSections[sectionKey];
        const isCopied = copiedSection === sectionKey;
        const jsonString = JSON.stringify(data, null, 2);

        return (
            <div className="bg-[var(--hoverBackground)] rounded-lg border border-[var(--primaryBorder)] overflow-hidden">
                <div
                    className="flex items-center justify-between p-4 cursor-pointer hover:bg-[var(--primaryBackground)] transition-colors"
                    onClick={() => toggleSection(sectionKey)}
                >
                    <h3 className="text-lg font-semibold text-[var(--primaryText)] flex items-center gap-2">
                        {title}
                        <span className="text-xs text-[var(--secondaryText)] font-normal">
                            ({Object.keys(data).length} {Object.keys(data).length === 1 ? 'property' : 'properties'})
                        </span>
                    </h3>
                    <div className="flex items-center gap-2">
                        <button
                            onClick={(e) => {
                                e.stopPropagation();
                                handleCopy(jsonString, sectionKey);
                            }}
                            className="p-2 hover:bg-[var(--primaryBackground)] rounded transition-colors"
                            title="Copy JSON"
                        >
                            {isCopied ? (
                                <Check className="w-4 h-4 text-green-500" />
                            ) : (
                                <Copy className="w-4 h-4 text-[var(--secondaryText)]" />
                            )}
                        </button>
                        {isExpanded ? (
                            <ChevronUp className="w-5 h-5 text-[var(--secondaryText)]" />
                        ) : (
                            <ChevronDown className="w-5 h-5 text-[var(--secondaryText)]" />
                        )}
                    </div>
                </div>

                {isExpanded && (
                    <div className="border-t border-[var(--primaryBorder)]">
                        <pre className="p-4 overflow-x-auto text-sm text-[var(--primaryText)] bg-[var(--primaryBackground)] font-mono">
                            {jsonString}
                        </pre>
                    </div>
                )}
            </div>
        );
    };

    return (
        <Protected>
            <div className="flex h-screen bg-background">
                <Sidebar />

                <main className="flex-1 overflow-auto">
                    <div className="max-w-7xl mx-auto p-8">
                        {/* Header */}
                        <div className="mb-8">
                            <div className="flex items-center gap-3 mb-2">
                                <Database className="w-8 h-8 text-[var(--primaryText)]" />
                                <h1 className="text-3xl font-bold text-[var(--primaryText)]">
                                    Database Schema Extractor
                                </h1>
                            </div>
                            <p className="text-[var(--secondaryText)]">
                                Test the SQL and NoSQL database schema extraction system
                            </p>
                        </div>

                        {/* Input Section */}
                        <div className="bg-[var(--hoverBackground)] rounded-xl border border-[var(--primaryBorder)] p-6 mb-6">
                            <div className="space-y-4">
                                {/* Connection String Input */}
                                <div>
                                    <label className="block text-sm font-medium text-[var(--primaryText)] mb-2">
                                        Connection String
                                    </label>
                                    <input
                                        type="text"
                                        value={connectionString}
                                        onChange={(e) => setConnectionString(e.target.value)}
                                        placeholder="Enter database connection string..."
                                        className="w-full px-4 py-3 bg-[var(--primaryBackground)] border border-[var(--primaryBorder)] rounded-lg text-[var(--primaryText)] placeholder-[var(--secondaryText)] focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                                    />
                                </div>

                                {/* Sample Size Input */}
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-[var(--primaryText)] mb-2">
                                            Sample Size (optional)
                                        </label>
                                        <input
                                            type="number"
                                            value={sampleSize}
                                            onChange={(e) => setSampleSize(e.target.value)}
                                            placeholder="100"
                                            className="w-full px-4 py-3 bg-[var(--primaryBackground)] border border-[var(--primaryBorder)] rounded-lg text-[var(--primaryText)] placeholder-[var(--secondaryText)] focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                                        />
                                    </div>
                                </div>

                                {/* Action Buttons */}
                                <div className="flex gap-3">
                                    <button
                                        onClick={handleListDatabases}
                                        disabled={listingDatabases || loading || !connectionString.trim()}
                                        className="flex-1 px-6 py-3 bg-purple-600 hover:bg-purple-700 disabled:bg-gray-600 disabled:cursor-not-allowed text-white rounded-lg font-medium transition-all flex items-center justify-center gap-2"
                                    >
                                        {listingDatabases ? (
                                            <>
                                                <Loader2 className="w-5 h-5 animate-spin" />
                                                Listing Databases...
                                            </>
                                        ) : (
                                            <>
                                                <List className="w-5 h-5" />
                                                List & Extract
                                            </>
                                        )}
                                    </button>
                                </div>
                            </div>
                        </div>

                        {/* Database Selector */}
                        {showDatabaseSelector && availableDatabases.length > 0 && (
                            <div className="bg-[var(--hoverBackground)] rounded-xl border border-[var(--primaryBorder)] p-6 mb-6">
                                <h3 className="text-lg font-semibold text-[var(--primaryText)] mb-4">
                                    Select Database to Extract ({availableDatabases.length} found)
                                </h3>
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                                    {availableDatabases.map((db) => (
                                        <button
                                            key={db.name}
                                            onClick={() => handleDatabaseSelect(db.name)}
                                            disabled={loading}
                                            className="p-4 bg-[var(--primaryBackground)] hover:bg-blue-600/10 border border-[var(--primaryBorder)] hover:border-blue-500 rounded-lg text-left transition-all disabled:opacity-50 disabled:cursor-not-allowed group"
                                        >
                                            <div className="flex items-start justify-between">
                                                <div className="flex-1">
                                                    <div className="font-semibold text-[var(--primaryText)] group-hover:text-blue-500 transition-colors">
                                                        {db.name}
                                                    </div>
                                                    {db.type && (
                                                        <div className="text-xs text-[var(--secondaryText)] mt-1">
                                                            {db.type}
                                                        </div>
                                                    )}
                                                    {db.sizeOnDisk !== undefined && (
                                                        <div className="text-xs text-[var(--secondaryText)] mt-1">
                                                            {formatBytes(db.sizeOnDisk)}
                                                        </div>
                                                    )}
                                                </div>
                                                <Play className="w-5 h-5 text-[var(--secondaryText)] group-hover:text-blue-500 transition-colors" />
                                            </div>
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Results Section */}
                        {result && (
                            <div className="space-y-4">
                                {/* Error Display */}
                                {!result.success && (
                                    <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-4">
                                        <div className="flex items-start gap-3">
                                            <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
                                            <div>
                                                <h3 className="text-red-500 font-semibold mb-1">Error</h3>
                                                <p className="text-red-400">{result.error}</p>
                                                {result.details && (
                                                    <p className="text-red-400/70 text-sm mt-2">{result.details}</p>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {/* Success Display */}
                                {result.success && (
                                    <>
                                        {/* Classification */}
                                        {renderJsonSection('Classification', result.classification, 'classification')}

                                        {/* Raw Schema */}
                                        {renderJsonSection('Raw Schema', result.rawSchema, 'rawSchema')}

                                        {/* Adapted Schema */}
                                        {renderJsonSection('Adapted Schema (Frontend Format)', result.adaptedSchema, 'adaptedSchema')}

                                        {/* Metadata */}
                                        {renderJsonSection('Metadata', result.metadata, 'metadata')}

                                        {/* Summary Stats */}
                                        {result.adaptedSchema && Array.isArray(result.adaptedSchema) && (
                                            <div className="bg-green-500/10 border border-green-500/30 rounded-lg p-4">
                                                <h3 className="text-green-500 font-semibold mb-2">Extraction Summary</h3>
                                                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                                                    <div>
                                                        <div className="text-[var(--secondaryText)]">Database Type</div>
                                                        <div className="text-[var(--primaryText)] font-medium">
                                                            {result.classification?.type}
                                                        </div>
                                                    </div>
                                                    <div>
                                                        <div className="text-[var(--secondaryText)]">Category</div>
                                                        <div className="text-[var(--primaryText)] font-medium">
                                                            {result.classification?.category}
                                                        </div>
                                                    </div>
                                                    <div>
                                                        <div className="text-[var(--secondaryText)]">Models Found</div>
                                                        <div className="text-[var(--primaryText)] font-medium">
                                                            {result.adaptedSchema.length}
                                                        </div>
                                                    </div>
                                                    <div>
                                                        <div className="text-[var(--secondaryText)]">Total Properties</div>
                                                        <div className="text-[var(--primaryText)] font-medium">
                                                            {result.adaptedSchema.reduce((acc: number, model: any) =>
                                                                acc + (model.properties?.length || 0), 0
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        )}
                                    </>
                                )}
                            </div>
                        )}

                        {/* Info Box */}
                        {!result && (
                            <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-4">
                                <div className="flex items-start gap-3">
                                    <AlertCircle className="w-5 h-5 text-blue-500 flex-shrink-0 mt-0.5" />
                                    <div className="text-sm text-blue-400">
                                        <p className="font-semibold mb-2">How to use:</p>
                                        <ol className="list-decimal list-inside space-y-1 text-blue-400/80">
                                            <li>Enter a database connection string</li>
                                            <li>Click "List & Extract" to check for multiple databases</li>
                                            <li>If multiple databases are found, select one to extract</li>
                                            <li>Review the classification, raw schema, and adapted schema results</li>
                                        </ol>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                </main>
            </div>
        </Protected>
    );
};

export default DatabaseTestPage;
