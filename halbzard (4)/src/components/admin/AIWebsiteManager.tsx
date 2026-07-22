/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Upgraded AI Website Manager & Development Assistant
 * Designed in the style of Google AI Studio (Free Version)
 * For Halbzard Dark Luxury Platform
 */

import React, { useState, useEffect, useRef } from 'react';
import { 
  Sparkles, History, Check, AlertCircle, RefreshCw, Undo, Lock, ShieldAlert,
  FileText, ChevronRight, Play, Eye, Code, ArrowRight, Settings, Info, CheckCircle,
  HelpCircle, Trash2, Calendar, HardDrive, AlertTriangle, Key, ArrowUpRight,
  Upload, Search, Plus, Edit2, Copy, Smartphone, Tablet, Monitor, Image, FileCode,
  FileArchive, File, X, PlayCircle, StopCircle, CornerDownLeft, BookOpen,
  Cpu, Moon, Sun, Layers, HelpCircle as QuestionIcon
} from 'lucide-react';
import Markdown from 'react-markdown';
import { useLanguage } from '../../context/LanguageContext';

// Types and Interfaces
interface ProposedFileChange {
  filePath: string;
  operation: 'modify' | 'create' | 'delete';
  diffBefore?: string;
  diffAfter?: string;
  fullContent?: string;
}

interface ProposedUpdate {
  explanation: string;
  filesToChange: ProposedFileChange[];
  newVersion: string;
}

interface BackupHistoryItem {
  id: string;
  version: string;
  timestamp: string;
  description: string;
  backedUpFiles: string[];
}

interface AIActivityLog {
  id: string;
  adminName: string;
  prompt: string;
  timestamp: string;
  status: 'Generated' | 'Applied' | 'Rolled Back' | 'Failed';
  version: string;
}

interface AttachedFile {
  id: string;
  name: string;
  type: string;
  size: number;
  content: string; // Plain text or base64 data url
}

interface ChatMessage {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  timestamp: string;
  files?: AttachedFile[];
  proposal?: ProposedUpdate | null;
}

interface ChatConversation {
  id: string;
  title: string;
  messages: ChatMessage[];
  createdAt: string;
  updatedAt: string;
}

interface AIWebsiteManagerProps {
  currentProfile: any;
}

export default function AIWebsiteManager({ currentProfile }: AIWebsiteManagerProps) {
  const { language } = useLanguage();
  
  // Theme settings (Dark Luxury vs. Studio Light Mode)
  const [managerTheme, setManagerTheme] = useState<'dark' | 'light'>('dark');

  // Network Fetch Wrap with Admin Tokens
  const adminFetch = async (url: string, options: RequestInit = {}) => {
    const adminToken = localStorage.getItem('halbzard_admin_token') || '';
    const headers = {
      'Content-Type': 'application/json',
      ...options.headers,
      'Authorization': `Bearer ${adminToken}`,
      'x-admin-token': adminToken,
    };
    return fetch(url, { ...options, headers });
  };

  // Chat Conversations State (Stored in localStorage)
  const [conversations, setConversations] = useState<ChatConversation[]>([]);
  const [activeConvId, setActiveConvId] = useState<string>('');
  const [chatSearchQuery, setChatSearchQuery] = useState('');
  const [editingConvId, setEditingConvId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState('');

  // active prompt input and attachments
  const [prompt, setPrompt] = useState('');
  const [attachedFiles, setAttachedFiles] = useState<AttachedFile[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Model Selector State
  const [selectedModel, setSelectedModel] = useState<string>('gemini-3.6-flash');

  // Generator & UI states
  const [loading, setLoading] = useState(false);
  const [streamingText, setStreamingText] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const streamingTimerRef = useRef<any>(null);

  // Proposed Changes & Diff state
  const [proposedUpdate, setProposedUpdate] = useState<ProposedUpdate | null>(null);
  const [selectedFileIndex, setSelectedFileIndex] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Previews System variables
  const [previewDevice, setPreviewDevice] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
  const [previewPage, setPreviewPage] = useState<'home' | 'collections' | 'product' | 'checkout'>('home');

  // System states (fetched from server)
  const [systemVersion, setSystemVersion] = useState('v1.0.4');
  const [backups, setBackups] = useState<BackupHistoryItem[]>([]);
  const [activityLogs, setActivityLogs] = useState<AIActivityLog[]>([]);
  const [totalFilesCount, setTotalFilesCount] = useState(24);
  const [compilationLogs, setCompilationLogs] = useState<string>('');

  // Security confirmations
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [adminPassword, setAdminPassword] = useState('');
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [applying, setApplying] = useState(false);
  const [applyProgress, setApplyProgress] = useState(0);
  const [applyStep, setApplyStep] = useState('');

  // Right Developer Drawer toggle
  const [showDevWorkspace, setShowDevWorkspace] = useState(false);
  const [activeDevTab, setActiveDevTab] = useState<'diff' | 'preview' | 'logs' | 'memory'>('diff');

  // Chat window bottom scroll reference
  const chatBottomRef = useRef<HTMLDivElement>(null);

  // Project Memory (Static descriptors)
  const PROJECT_MEMORY = {
    websiteName: "Halbzard Dark Luxury Store",
    brandColors: "Primary: Charcoal / Off-Black (#0C0C0C), Accent: Champagne Gold (#C8AA65)",
    logo: "Minimalist geometric double-Z infinity glyph",
    language: "Multilingual supporting English and Central Kurdish (Soranî)",
    designSystem: "Display: Space Grotesk / Playfair Display, Body: Inter, Mono: JetBrains Mono. Dense padded, floating cards, fine golden borders.",
    databaseStructure: "Simulated in src/db_sim.json: profiles, products, categories, orders, coupons, settings.",
    adminRoles: "Super Admin (Full CRUD + code edits), Read Only (View metrics)",
    products: "Premium jackets, aviators, hoodies, and luxury unisex streetwear.",
  };

  // Quick Prompt Suggestions
  const PROMPT_SUGGESTIONS = [
    { text: 'Create Winter Promo Banner', prompt: 'Create a winter apparel discount banner (30% off classic jackets) with elegant white snow styling on the homepage.' },
    { text: 'Add Wishlist Button', prompt: 'Add a premium gold floating heart "Add to Wishlist" button to all product detail pages next to the purchase option.' },
    { text: 'Add COD Badge', prompt: 'Add a gold "Cash on Delivery Available in Erbil" badge on all product detail pages next to the checkout button.' },
    { text: 'Add Product Reviews', prompt: 'Create a beautiful customer product review and rating system component on the product details view.' }
  ];

  // Load conversations from local storage
  useEffect(() => {
    const savedConvs = localStorage.getItem('halbzard_ai_conversations');
    if (savedConvs) {
      try {
        const parsed = JSON.parse(savedConvs);
        setConversations(parsed);
        if (parsed.length > 0) {
          setActiveConvId(parsed[0].id);
        } else {
          createNewConversation();
        }
      } catch (e) {
        createNewConversation();
      }
    } else {
      createNewConversation();
    }
    fetchAIStates();
  }, []);

  // Save conversations to localStorage whenever they change
  const saveConversations = (updated: ChatConversation[]) => {
    setConversations(updated);
    localStorage.setItem('halbzard_ai_conversations', JSON.stringify(updated));
  };

  // Scroll to bottom of chat
  const scrollToBottom = () => {
    setTimeout(() => {
      chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 50);
  };

  useEffect(() => {
    scrollToBottom();
  }, [activeConvId, streamingText]);

  // Load backend states
  const fetchAIStates = async () => {
    try {
      const res = await adminFetch('/api/admin/ai/state');
      if (res.ok) {
        const data = await res.json();
        setSystemVersion(data.version || 'v1.0.4');
        setBackups(data.backups || []);
        setActivityLogs(data.logs || []);
        setTotalFilesCount(data.totalFiles || 24);
      }
    } catch (e) {
      console.error("Failed to load AI Manager backend states", e);
    }
  };

  // Create a new chat session
  const createNewConversation = () => {
    const newId = 'conv_' + Date.now();
    const newConv: ChatConversation = {
      id: newId,
      title: `New Chat Session #${conversations.length + 1}`,
      messages: [
        {
          id: 'welcome',
          sender: 'ai',
          text: `Welcome to **Halbzard AI Website Architect & Studio**. I am your dedicated autonomous software developer.
          
How can I assist you with your luxury boutique store today?
          
*   **Need a visual edit?** Try: *"Add a golden promotion banner to the homepage"* or *"Improve mobile navigation touch targets"*
*   **Need a database feature?** Try: *"Create a coupon discount system"* or *"Add Erbil Shipping configurations"*
*   **Have a layout screenshot?** Drag and drop or paste your screenshot here and ask me to analyze or recreate its design!`,
          timestamp: new Date().toISOString()
        }
      ],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    const updated = [newConv, ...conversations];
    saveConversations(updated);
    setActiveConvId(newId);
    setProposedUpdate(null);
  };

  // Delete a chat conversation
  const deleteConversation = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = conversations.filter(c => c.id !== id);
    saveConversations(updated);
    if (activeConvId === id) {
      if (updated.length > 0) {
        setActiveConvId(updated[0].id);
      } else {
        createNewConversation();
      }
    }
  };

  // Rename a chat conversation
  const startRenameConversation = (id: string, title: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingConvId(id);
    setEditingTitle(title);
  };

  const commitRenameConversation = () => {
    if (!editingTitle.trim() || !editingConvId) return;
    const updated = conversations.map(c => {
      if (c.id === editingConvId) {
        return { ...c, title: editingTitle, updatedAt: new Date().toISOString() };
      }
      return c;
    });
    saveConversations(updated);
    setEditingConvId(null);
  };

  // Search filter for chats
  const filteredConversations = conversations.filter(c => 
    c.title.toLowerCase().includes(chatSearchQuery.toLowerCase()) ||
    c.messages.some(m => m.text.toLowerCase().includes(chatSearchQuery.toLowerCase()))
  );

  const activeConversation = conversations.find(c => c.id === activeConvId);

  // File Upload Handlers
  const triggerFileSelection = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      Array.from(e.target.files).forEach(f => addFile(f));
    }
  };

  const addFile = (file: File) => {
    const reader = new FileReader();
    const isImage = file.type.startsWith('image/');
    
    reader.onload = (e) => {
      const result = e.target?.result as string;
      const newFile: AttachedFile = {
        id: 'file_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7),
        name: file.name,
        type: file.type,
        size: file.size,
        content: result // full text or base64 data URL
      };
      setAttachedFiles(prev => [...prev, newFile]);
    };

    if (isImage) {
      reader.readAsDataURL(file);
    } else {
      reader.readAsText(file);
    }
  };

  // Drag and Drop support
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      Array.from(e.dataTransfer.files).forEach(f => addFile(f));
    }
  };

  // Paste Screenshot support
  const handleTextAreaPaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (let i = 0; i < items.length; i++) {
      if (items[i].type.indexOf('image') !== -1) {
        const file = items[i].getAsFile();
        if (file) {
          addFile(file);
        }
      }
    }
  };

  const removeAttachedFile = (id: string) => {
    setAttachedFiles(prev => prev.filter(f => f.id !== id));
  };

  // AI Response Generator with Typing/Streaming Effect
  const handleSendMessage = async (promptOverride?: string) => {
    const activePrompt = promptOverride || prompt;
    if (!activePrompt.trim() && attachedFiles.length === 0) return;

    // Build the user message
    const userMsg: ChatMessage = {
      id: 'msg_' + Date.now(),
      sender: 'user',
      text: activePrompt,
      timestamp: new Date().toISOString(),
      files: [...attachedFiles]
    };

    // Update active conversation locally
    const currentConv = activeConversation;
    if (!currentConv) return;

    const updatedMessages = [...currentConv.messages, userMsg];
    const updatedConv = {
      ...currentConv,
      messages: updatedMessages,
      updatedAt: new Date().toISOString()
    };
    saveConversations(conversations.map(c => c.id === activeConvId ? updatedConv : c));

    // Reset prompt and file bars
    setPrompt('');
    setAttachedFiles([]);
    setLoading(true);
    setStreamingText('');
    setIsStreaming(true);
    setError(null);
    setSuccess(null);
    setProposedUpdate(null);

    // Extract history context (exclude the newly added message for backend mapping)
    const historyContext = currentConv.messages
      .filter(m => m.id !== 'welcome')
      .map(m => ({
        sender: m.sender,
        text: m.text
      }));

    try {
      const response = await adminFetch('/api/admin/ai/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: activePrompt,
          history: historyContext,
          files: userMsg.files,
          model: selectedModel
        })
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to generate code changes or response.');
      }

      if (data.success && data.proposal) {
        const proposal: ProposedUpdate = data.proposal;
        
        // Gorgeous simulated streaming character-by-character typing of the explanation
        let currentTextIndex = 0;
        const explanationText = proposal.explanation || '';
        
        if (explanationText) {
          // Calculate a smooth chunk typing rate
          const stepSize = Math.max(1, Math.floor(explanationText.length / 100));
          
          streamingTimerRef.current = setInterval(() => {
            currentTextIndex += stepSize;
            if (currentTextIndex >= explanationText.length) {
              clearInterval(streamingTimerRef.current);
              setStreamingText(explanationText);
              setIsStreaming(false);
              setLoading(false);
              
              // Map final response into the chat conversation
              const aiMsg: ChatMessage = {
                id: 'ai_' + Date.now(),
                sender: 'ai',
                text: explanationText,
                timestamp: new Date().toISOString(),
                proposal: proposal.filesToChange && proposal.filesToChange.length > 0 ? proposal : null
              };
              
              const finalConv = {
                ...updatedConv,
                messages: [...updatedMessages, aiMsg],
                title: currentConv.title.startsWith('New Chat Session') 
                  ? activePrompt.slice(0, 30) + (activePrompt.length > 30 ? '...' : '') 
                  : currentConv.title,
                updatedAt: new Date().toISOString()
              };
              saveConversations(conversations.map(c => c.id === activeConvId ? finalConv : c));
              
              // If code edits were generated, highlight the proposals tab immediately
              if (proposal.filesToChange && proposal.filesToChange.length > 0) {
                setProposedUpdate(proposal);
                setSelectedFileIndex(0);
                setShowDevWorkspace(true);
                setActiveDevTab('diff');
                
                // Switch preview page based on user intent
                const lowerPrompt = activePrompt.toLowerCase();
                if (lowerPrompt.includes('reviews') || lowerPrompt.includes('review') || lowerPrompt.includes('rating')) {
                  setPreviewPage('product');
                } else if (lowerPrompt.includes('checkout') || lowerPrompt.includes('cod') || lowerPrompt.includes('cash') || lowerPrompt.includes('erbil')) {
                  setPreviewPage('checkout');
                } else if (lowerPrompt.includes('filter') || lowerPrompt.includes('zara')) {
                  setPreviewPage('collections');
                } else {
                  setPreviewPage('home');
                }
              }
              fetchAIStates();
            } else {
              setStreamingText(explanationText.slice(0, currentTextIndex) + '▎');
            }
          }, 15);
        } else {
          // Fallback if explanation is blank
          setIsStreaming(false);
          setLoading(false);
        }
      }
    } catch (err: any) {
      setIsStreaming(false);
      setLoading(false);
      setError(err.message || 'Communication with the AI services failed. Please check backend environment configurations.');
      
      const aiErrorMsg: ChatMessage = {
        id: 'error_' + Date.now(),
        sender: 'ai',
        text: `⚠️ **Architect Service Error:** ${err.message || 'The model could not process this prompt. Please check your workspace settings and Secrets configurations.'}`,
        timestamp: new Date().toISOString()
      };
      
      saveConversations(conversations.map(c => c.id === activeConvId ? {
        ...updatedConv,
        messages: [...updatedMessages, aiErrorMsg]
      } : c));
    }
  };

  // Stop current streaming generation
  const stopGeneration = () => {
    if (streamingTimerRef.current) {
      clearInterval(streamingTimerRef.current);
    }
    setIsStreaming(false);
    setLoading(false);
    setStreamingText(prev => prev + '\n\n*[Generation stopped by administrator]*');
  };

  // Regenerate last user request
  const regenerateLastResponse = () => {
    if (!activeConversation || activeConversation.messages.length < 2) return;
    const messages = activeConversation.messages;
    
    // Find the last user message
    let lastUserPrompt = '';
    for (let i = messages.length - 1; i >= 0; i--) {
      if (messages[i].sender === 'user') {
        lastUserPrompt = messages[i].text;
        break;
      }
    }
    
    if (lastUserPrompt) {
      // Remove the last AI and User message to clean history
      const trimmedMessages = messages.slice(0, -1);
      const cleanedConv = {
        ...activeConversation,
        messages: trimmedMessages
      };
      saveConversations(conversations.map(c => c.id === activeConvId ? cleanedConv : c));
      handleSendMessage(lastUserPrompt);
    }
  };

  // Apply Changes Pipeline
  const handleApplyClick = (proposal: ProposedUpdate) => {
    setProposedUpdate(proposal);
    setPasswordError(null);
    setAdminPassword('');
    setShowConfirmModal(true);
  };

  const handleConfirmApply = async () => {
    if (!adminPassword) {
      setPasswordError('Please confirm your administrative password.');
      return;
    }
    if (!proposedUpdate) return;

    setPasswordError(null);
    setApplying(true);
    setShowConfirmModal(false);
    setApplyProgress(10);
    setApplyStep('Verifying security token and Super Admin authorizations...');

    // Progress updates
    const progressTimer = setInterval(() => {
      setApplyProgress(prev => {
        if (prev >= 85) {
          clearInterval(progressTimer);
          return 85;
        }
        return prev + Math.floor(Math.random() * 8) + 3;
      });
    }, 400);

    setApplyStep(`Injecting secure rollback checkpoints and backing up ${proposedUpdate.filesToChange.length} file(s)...`);

    try {
      const response = await adminFetch('/api/admin/ai/apply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          proposal: proposedUpdate,
          confirmPassword: adminPassword,
          adminName: currentProfile?.full_name || 'Owner Admin'
        })
      });

      clearInterval(progressTimer);
      const data = await response.json();

      if (response.ok && data.success) {
        setCompilationLogs(data.buildLogs || 'TypeScript syntax & build successfully compiled without issues.');
        setApplyProgress(100);
        setApplyStep('Website successfully updated! Live dev hot reloading triggered.');
        
        setTimeout(() => {
          setApplying(false);
          setSuccess(`The requested features have been successfully compiled and written to ${proposedUpdate.filesToChange.length} file(s). System upgraded to version ${data.newVersion}.`);
          setProposedUpdate(null);
          fetchAIStates();
        }, 1200);
      } else {
        setApplying(false);
        setCompilationLogs(data.buildLogs || 'Compilation failed. See error logs.');
        setError(data.error || 'Applied changes failed compiling checks. See compilation logs panel for details.');
        setActiveDevTab('logs');
        setShowDevWorkspace(true);
      }
    } catch (err: any) {
      clearInterval(progressTimer);
      setApplying(false);
      setError('Failed to apply update. Workspace encountered an unexpected build error.');
    }
  };

  // Rollback to Snapshot
  const handleRollback = async (backupId: string, version: string) => {
    if (!confirm(`Are you sure you want to rollback the entire system to version ${version}? This will revert all modified files to the original backup state.`)) return;
    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const res = await adminFetch('/api/admin/ai/rollback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ backupId })
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setSuccess(`Website successfully rolled back to version ${data.restoredVersion}. Previous state fully restored.`);
        fetchAIStates();
      } else {
        setError(data.error || 'Failed to trigger website rollback.');
      }
    } catch (e) {
      setError('Rollback failed due to server timeout or build pipeline error.');
    } finally {
      setLoading(false);
    }
  };

  const activeChange = proposedUpdate?.filesToChange[selectedFileIndex];

  return (
    <div className={`flex flex-col h-[calc(100vh-140px)] min-h-[550px] border border-stone-800 rounded overflow-hidden text-xs ${
      managerTheme === 'dark' ? 'bg-[#0a0a0a] text-stone-200' : 'bg-stone-50 text-stone-900'
    }`}>
      
      {/* Upper Unified Admin Header */}
      <div className={`px-5 py-3 border-b border-stone-800 flex flex-wrap items-center justify-between gap-4 shrink-0 bg-stone-950/80`}>
        <div className="flex items-center gap-3">
          <div className="h-8 w-8 rounded-full bg-amber-500/10 border border-amber-500/20 flex items-center justify-center">
            <Sparkles className="h-4.5 w-4.5 text-amber-500 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-xs font-bold uppercase tracking-widest text-amber-500 font-sans">
                AI Website Architect & Developer
              </h3>
              <span className="bg-amber-950/60 text-amber-400 border border-amber-900/40 px-1.5 py-0.5 rounded text-[8px] font-mono font-bold uppercase">
                Super Admin Core
              </span>
            </div>
            <p className="text-[10px] text-stone-400 font-serif">
              Google AI Studio (Free Version) specialised workspace for Halbzard Dark Luxury Platform
            </p>
          </div>
        </div>

        {/* Global Controls & Status */}
        <div className="flex items-center gap-4">
          
          {/* Theme Selector */}
          <button 
            onClick={() => setManagerTheme(prev => prev === 'dark' ? 'light' : 'dark')}
            className="p-1.5 rounded bg-stone-900/60 border border-stone-800 hover:border-stone-700 text-stone-400 hover:text-amber-500 transition-all cursor-pointer"
            title="Toggle workspace layout theme"
          >
            {managerTheme === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
          </button>

          {/* Model Selection */}
          <div className="flex items-center gap-1.5 bg-stone-900/80 border border-stone-800 px-2 py-1 rounded">
            <Cpu className="h-3.5 w-3.5 text-amber-500" />
            <select
              value={selectedModel}
              onChange={(e) => setSelectedModel(e.target.value)}
              className="bg-transparent text-[10px] font-mono font-bold text-amber-400 focus:outline-none cursor-pointer uppercase tracking-wider"
            >
              <option value="gemini-3.6-flash" className="bg-stone-950 text-stone-300">Gemini 3.6 Flash (Free)</option>
              <option value="gemini-3.5-flash" className="bg-stone-950 text-stone-300">Gemini 3.5 Flash (Standard)</option>
              <option value="gemini-3.1-flash-lite" className="bg-stone-950 text-stone-300">Gemini 3.1 Flash Lite (Lite)</option>
              <option value="gemini-3.1-pro-preview" className="bg-stone-950 text-stone-300">Gemini 3.1 Pro (Premium)</option>
            </select>
          </div>

          {/* Status Monitor */}
          <div className="hidden sm:flex gap-4 border-l border-stone-800 pl-4 font-mono text-[10px]">
            <div className="text-left">
              <span className="block text-[8px] text-stone-500 uppercase font-semibold">Active Ver</span>
              <span className="text-amber-500 font-bold">{systemVersion}</span>
            </div>
            <div className="text-left">
              <span className="block text-[8px] text-stone-500 uppercase font-semibold">Workspace</span>
              <span className="text-emerald-500 font-bold flex items-center gap-1">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" /> Ready
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Panel Division */}
      <div className="flex flex-1 overflow-hidden">
        
        {/* Left Drawer Workspace: Chats, Snapshot Backups, and Memory */}
        <div className={`w-64 border-r border-stone-800 flex flex-col shrink-0 bg-stone-950/30 overflow-y-auto`}>
          
          {/* New Chat Actions bar */}
          <div className="p-3 border-b border-stone-800 flex gap-2">
            <button
              onClick={createNewConversation}
              className="flex-1 bg-amber-500 hover:bg-amber-600 text-stone-950 text-[10px] font-bold uppercase tracking-widest py-2 rounded flex items-center justify-center gap-1.5 shadow transition-all cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
              New Chat Session
            </button>
          </div>

          {/* Chat conversations filter */}
          <div className="p-2 border-b border-stone-800 relative">
            <Search className="absolute left-4 top-4 h-3.5 w-3.5 text-stone-500" />
            <input
              type="text"
              value={chatSearchQuery}
              onChange={(e) => setChatSearchQuery(e.target.value)}
              placeholder="Search chat sessions..."
              className="w-full pl-8 pr-3 py-1.5 text-[10px] border border-stone-800 bg-stone-900/40 rounded focus:outline-none focus:border-amber-900/60 font-serif"
            />
          </div>

          {/* Conversations Menu Section */}
          <div className="p-3 space-y-1.5 border-b border-stone-800">
            <div className="text-[9px] uppercase tracking-wider text-stone-500 font-mono font-bold">
              Chat Histories ({filteredConversations.length})
            </div>
            <div className="space-y-1 max-h-40 overflow-y-auto pr-1">
              {filteredConversations.map(conv => {
                const isActive = conv.id === activeConvId;
                const isEditing = conv.id === editingConvId;
                return (
                  <div
                    key={conv.id}
                    onClick={() => {
                      if (!isEditing) {
                        setActiveConvId(conv.id);
                        setProposedUpdate(null);
                      }
                    }}
                    className={`p-2 rounded text-left transition-all relative group flex items-center justify-between cursor-pointer border ${
                      isActive 
                        ? 'bg-amber-500/10 border-amber-500/30 text-amber-400 font-bold' 
                        : 'border-transparent hover:bg-stone-900/40 text-stone-400 hover:text-stone-300'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 min-w-0 flex-1">
                      <FileText className={`h-3.5 w-3.5 shrink-0 ${isActive ? 'text-amber-500' : 'text-stone-500'}`} />
                      {isEditing ? (
                        <input
                          type="text"
                          value={editingTitle}
                          onChange={(e) => setEditingTitle(e.target.value)}
                          onBlur={commitRenameConversation}
                          onKeyDown={(e) => e.key === 'Enter' && commitRenameConversation()}
                          className="bg-stone-900 text-stone-100 border border-stone-700 px-1 py-0.5 rounded text-[10px] w-full focus:outline-none"
                          autoFocus
                          onClick={(e) => e.stopPropagation()}
                        />
                      ) : (
                        <span className="truncate pr-4 font-serif text-[11px]">{conv.title}</span>
                      )}
                    </div>
                    {!isEditing && (
                      <div className="hidden group-hover:flex items-center gap-1 absolute right-2 shrink-0 bg-gradient-to-l from-stone-900 pl-4 py-1">
                        <button
                          onClick={(e) => startRenameConversation(conv.id, conv.title, e)}
                          className="text-stone-500 hover:text-amber-500 p-0.5"
                          title="Rename chat session"
                        >
                          <Edit2 className="h-3 w-3" />
                        </button>
                        <button
                          onClick={(e) => deleteConversation(conv.id, e)}
                          className="text-stone-500 hover:text-rose-500 p-0.5"
                          title="Delete chat session"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Secure Backups Snapshots Section */}
          <div className="p-3 border-b border-stone-800 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[9px] uppercase tracking-wider text-stone-500 font-mono font-bold">Safe Snapshots ({backups.length})</span>
              <span className="text-[8px] font-mono font-bold text-emerald-400 uppercase">Rollback Active</span>
            </div>
            <div className="space-y-2 max-h-36 overflow-y-auto pr-1">
              {backups.length === 0 ? (
                <div className="text-[10px] text-stone-600 font-serif italic py-1">No backups generated. Changes applied will save snapshot automatically.</div>
              ) : (
                backups.slice(0, 5).map(bk => (
                  <div key={bk.id} className="border border-stone-900/80 bg-stone-900/10 p-2 rounded text-[10px] space-y-1 border-stone-800">
                    <div className="flex justify-between items-center font-mono">
                      <span className="font-bold text-amber-500">{bk.version}</span>
                      <button
                        onClick={() => handleRollback(bk.id, bk.version)}
                        className="text-[8px] px-1.5 py-0.5 bg-stone-800 hover:bg-stone-800 text-stone-300 hover:text-amber-400 border border-stone-800 rounded flex items-center gap-1 transition-all cursor-pointer font-bold"
                        title="Rollback core to this snapshot"
                      >
                        <Undo className="h-2.5 w-2.5" />
                        Restore
                      </button>
                    </div>
                    <p className="text-stone-400 leading-tight font-serif line-clamp-2">{bk.description}</p>
                    <span className="text-[8px] text-stone-500 font-mono block">
                      {new Date(bk.timestamp).toLocaleString()}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Brand Project Memory info */}
          <div className="p-3 space-y-2">
            <div className="flex items-center gap-1 text-stone-400">
              <BookOpen className="h-3.5 w-3.5 text-amber-500" />
              <span className="text-[9px] uppercase tracking-wider text-stone-500 font-mono font-bold">Store Memory Profile</span>
            </div>
            <div className="space-y-2 font-serif text-[10px] text-stone-400 leading-tight">
              <div>
                <strong className="text-stone-300 font-sans block text-[9px] uppercase">Website Name:</strong>
                {PROJECT_MEMORY.websiteName}
              </div>
              <div>
                <strong className="text-stone-300 font-sans block text-[9px] uppercase">Brand Colors:</strong>
                {PROJECT_MEMORY.brandColors}
              </div>
              <div>
                <strong className="text-stone-300 font-sans block text-[9px] uppercase">Logo Profile:</strong>
                {PROJECT_MEMORY.logo}
              </div>
              <div>
                <strong className="text-stone-300 font-sans block text-[9px] uppercase">Design Guidelines:</strong>
                {PROJECT_MEMORY.designSystem}
              </div>
            </div>
          </div>

        </div>

        {/* Center Main Chat Canvas Panel */}
        <div className="flex-1 flex flex-col min-w-0 bg-stone-900/10">
          
          {/* Main Error/Success Banners */}
          {success && (
            <div className="mx-4 mt-4 flex items-start gap-3 bg-emerald-950/20 border border-emerald-900/50 p-3 rounded text-[11px] text-emerald-300 shrink-0">
              <CheckCircle className="h-4.5 w-4.5 text-emerald-400 shrink-0 mt-0.5 animate-bounce" />
              <div className="space-y-0.5">
                <p className="font-bold text-emerald-200">Execution Completed Successfully</p>
                <p className="text-stone-300 leading-relaxed font-serif">{success}</p>
              </div>
              <button onClick={() => setSuccess(null)} className="ml-auto p-0.5 text-stone-400 hover:text-stone-200">
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {error && (
            <div className="mx-4 mt-4 flex items-start gap-3 bg-rose-950/20 border border-rose-900/50 p-3 rounded text-[11px] text-rose-300 shrink-0">
              <AlertCircle className="h-4.5 w-4.5 text-rose-400 shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <p className="font-bold text-rose-200">Processing Exception Encountered</p>
                <p className="text-stone-300 leading-relaxed font-serif">{error}</p>
              </div>
              <button onClick={() => setError(null)} className="ml-auto p-0.5 text-stone-400 hover:text-stone-200">
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {/* Active Apply progress screen */}
          {applying && (
            <div className="m-4 border border-amber-900/50 bg-stone-950/95 p-5 rounded space-y-4 shadow-2xl animate-pulse shrink-0">
              <div className="flex justify-between items-center text-xs">
                <div className="flex items-center gap-2">
                  <RefreshCw className="h-3.5 w-3.5 animate-spin text-amber-500" />
                  <span className="font-bold uppercase tracking-wider text-amber-400 font-mono">Applying System Upgrades</span>
                </div>
                <span className="font-mono text-amber-500 font-bold">{applyProgress}%</span>
              </div>
              <div className="w-full bg-stone-900 h-1.5 border border-stone-800 rounded-full overflow-hidden">
                <div 
                  className="bg-amber-500 h-full transition-all duration-300 rounded-full" 
                  style={{ width: `${applyProgress}%` }}
                />
              </div>
              <p className="text-[10px] font-mono text-stone-400 italic">
                &gt; {applyStep}
              </p>
            </div>
          )}

          {/* Interactive Chat logs Pane */}
          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            
            {activeConversation && activeConversation.messages.map((msg, idx) => (
              <div
                key={msg.id || idx}
                className={`flex gap-3 max-w-3xl ${msg.sender === 'user' ? 'ml-auto flex-row-reverse' : 'mr-auto'}`}
              >
                {/* Avatar */}
                <div className={`h-7 w-7 rounded-full shrink-0 flex items-center justify-center font-bold text-[10px] ${
                  msg.sender === 'user' 
                    ? 'bg-amber-500 text-stone-950 font-mono' 
                    : 'bg-stone-800 text-amber-400 border border-stone-700'
                }`}>
                  {msg.sender === 'user' ? 'ME' : <Sparkles className="h-3.5 w-3.5 fill-current" />}
                </div>

                {/* Message Body Card */}
                <div className="space-y-2 min-w-0 max-w-full">
                  <div className={`p-3.5 rounded-lg border leading-relaxed font-serif text-[11.5px] whitespace-pre-wrap ${
                    msg.sender === 'user'
                      ? 'bg-stone-900 border-amber-950/40 text-stone-200 rounded-tr-none'
                      : 'bg-stone-950/60 border-stone-800 text-stone-300 rounded-tl-none'
                  }`}>
                    
                    {/* Render Multimodal Attachments inside message card */}
                    {msg.files && msg.files.length > 0 && (
                      <div className="flex flex-wrap gap-2 mb-3 pb-3 border-b border-stone-800">
                        {msg.files.map(f => (
                          <div key={f.id} className="bg-stone-950 border border-stone-800 p-1.5 rounded flex items-center gap-1.5 font-mono text-[9px] text-stone-400">
                            {f.type.startsWith('image/') ? (
                              <div className="relative h-6 w-10 border border-stone-800 rounded bg-stone-900 overflow-hidden shrink-0">
                                <img src={f.content} alt={f.name} className="h-full w-full object-cover" referrerPolicy="no-referrer" />
                              </div>
                            ) : (
                              <FileCode className="h-4 w-4 text-amber-500 shrink-0" />
                            )}
                            <div className="truncate max-w-32">
                              <span className="block font-bold text-stone-300 truncate leading-tight">{f.name}</span>
                              <span className="text-[7px] text-stone-500 block">{(f.size/1024).toFixed(1)} KB</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Markdown rendering of response */}
                    <div className="prose prose-invert prose-stone max-w-none text-stone-300 leading-normal">
                      <Markdown>{msg.text}</Markdown>
                    </div>

                    {/* Code Actions Proposed block */}
                    {msg.proposal && (
                      <div className="mt-4 border border-amber-950/40 bg-amber-950/5 p-3 rounded-md space-y-2.5 font-sans">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-1.5">
                            <Code className="h-4 w-4 text-amber-500" />
                            <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400">Website Updates Generated</span>
                          </div>
                          <span className="text-[8px] px-1.5 py-0.5 bg-amber-950 border border-amber-900/50 text-amber-400 font-mono rounded font-bold">
                            {msg.proposal.filesToChange.length} File(s) Proposed
                          </span>
                        </div>
                        <p className="text-[10.5px] text-stone-400 leading-snug">
                          The assistant generated a compilation-verified set of code improvements. Click below to review the interactive file-by-file diff and test responsiveness before deployment.
                        </p>
                        <div className="flex items-center gap-2 pt-1">
                          <button
                            onClick={() => {
                              setProposedUpdate(msg.proposal!);
                              setSelectedFileIndex(0);
                              setShowDevWorkspace(true);
                              setActiveDevTab('diff');
                            }}
                            className="bg-amber-500 hover:bg-amber-600 text-stone-950 text-[10px] font-bold uppercase tracking-widest px-3 py-1.5 rounded flex items-center gap-1 cursor-pointer"
                          >
                            <Eye className="h-3 w-3" />
                            Review Proposal Diff
                          </button>
                          <button
                            onClick={() => handleApplyClick(msg.proposal!)}
                            className="bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-bold uppercase tracking-widest px-3 py-1.5 rounded flex items-center gap-1 cursor-pointer"
                          >
                            <Check className="h-3 w-3" />
                            Apply Changes
                          </button>
                        </div>
                      </div>
                    )}

                  </div>

                  <div className={`text-[8px] text-stone-500 font-mono ${msg.sender === 'user' ? 'text-right' : 'text-left'}`}>
                    {new Date(msg.timestamp).toLocaleTimeString()}
                  </div>
                </div>
              </div>
            ))}

            {/* Simulated Streaming Response block */}
            {isStreaming && streamingText && (
              <div className="flex gap-3 max-w-3xl mr-auto">
                <div className="h-7 w-7 rounded-full shrink-0 flex items-center justify-center font-bold text-[10px] bg-stone-800 text-amber-400 border border-stone-700">
                  <Sparkles className="h-3.5 w-3.5 fill-current animate-spin" />
                </div>
                <div className="space-y-2 min-w-0 max-w-full">
                  <div className="p-3.5 rounded-lg border leading-relaxed font-serif text-[11.5px] whitespace-pre-wrap bg-stone-950/60 border-stone-800 text-stone-300 rounded-tl-none">
                    <div className="prose prose-invert prose-stone max-w-none text-stone-300 leading-normal">
                      <Markdown>{streamingText}</Markdown>
                    </div>
                  </div>
                  <div className="text-[8px] text-stone-500 font-mono">Generating response...</div>
                </div>
              </div>
            )}

            <div ref={chatBottomRef} />
          </div>

          {/* Empty state welcome prompt suggestions */}
          {activeConversation && activeConversation.messages.length <= 1 && !isStreaming && (
            <div className="px-5 pb-4 max-w-2xl mx-auto space-y-3 shrink-0">
              <span className="text-[9px] uppercase tracking-wider text-stone-500 font-mono font-bold block text-center">Suggested Task Prompt Blueprints</span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {PROMPT_SUGGESTIONS.map((sug, idx) => (
                  <button
                    key={idx}
                    onClick={() => {
                      setPrompt(sug.prompt);
                    }}
                    className="text-left border border-stone-800 bg-stone-950/30 hover:bg-amber-950/5 hover:border-amber-900/40 p-2.5 rounded-md transition-all flex flex-col justify-between group cursor-pointer"
                  >
                    <span className="font-bold text-[10px] text-stone-300 group-hover:text-amber-400 flex items-center justify-between">
                      {sug.text}
                      <ArrowUpRight className="h-3 w-3 text-stone-600 group-hover:text-amber-500 transition-all" />
                    </span>
                    <p className="text-[9.5px] text-stone-500 mt-1 leading-relaxed truncate-3-lines">{sug.prompt}</p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Prompt input and multi-modal attachments drawer */}
          <div className="p-4 border-t border-stone-800 shrink-0 bg-stone-950/40">
            
            {/* Drag and drop overlay panel */}
            {isDragging && (
              <div 
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                className="mb-3 border-2 border-dashed border-amber-500/50 bg-amber-500/5 p-6 rounded-md text-center flex flex-col items-center justify-center gap-2 animate-pulse"
              >
                <Upload className="h-8 w-8 text-amber-500" />
                <span className="text-[11px] font-bold text-amber-400 uppercase tracking-wider">Drop your Screenshot or Source Code files here!</span>
                <span className="text-[9px] text-stone-500 font-serif leading-none">Supports images, code files, HTML, CSS, PDFs or ZIP packs.</span>
              </div>
            )}

            {/* Attached files row */}
            {attachedFiles.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-3">
                {attachedFiles.map(file => (
                  <div 
                    key={file.id} 
                    className="bg-stone-950 border border-stone-800 p-1.5 rounded flex items-center gap-2 font-mono text-[9.5px] text-stone-300"
                  >
                    {file.type.startsWith('image/') ? (
                      <Image className="h-3.5 w-3.5 text-amber-500 shrink-0" />
                    ) : (
                      <FileCode className="h-3.5 w-3.5 text-amber-500 shrink-0" />
                    )}
                    <span className="font-bold truncate max-w-40">{file.name}</span>
                    <span className="text-[8px] text-stone-500">({(file.size/1024).toFixed(1)} KB)</span>
                    <button 
                      onClick={() => removeAttachedFile(file.id)}
                      className="text-stone-500 hover:text-rose-400 p-0.5 shrink-0 cursor-pointer"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Main Interactive text editor input bar */}
            <div className="border border-stone-800 bg-stone-950/60 p-2 rounded-md focus-within:border-amber-900/60 transition-all flex flex-col gap-2">
              <textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                onPaste={handleTextAreaPaste}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSendMessage();
                  }
                }}
                placeholder="Message your Website Assistant in natural language (e.g., 'Create reviews section on product detail page' or 'Explain project design scheme')..."
                className="w-full h-16 bg-transparent text-stone-100 placeholder-stone-600 text-xs focus:outline-none resize-none font-serif leading-relaxed"
                disabled={loading || applying}
              />
              <div className="flex justify-between items-center border-t border-stone-900/80 pt-2 shrink-0">
                
                {/* File Attachment Triggers */}
                <div className="flex items-center gap-3">
                  <button
                    onClick={triggerFileSelection}
                    disabled={loading || applying}
                    className="text-stone-500 hover:text-amber-500 flex items-center gap-1 text-[10px] uppercase font-bold tracking-wider cursor-pointer"
                    title="Upload Screenshots, React files, ZIPs, or HTML/CSS"
                  >
                    <Upload className="h-3.5 w-3.5 text-stone-400 hover:text-amber-500" />
                    <span>Upload Attachment</span>
                  </button>
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileChange}
                    className="hidden"
                    multiple
                  />
                  <span className="text-[8px] text-stone-600 font-mono hidden sm:inline">
                    Drag-and-Drop or paste screenshots (Ctrl+V) directly!
                  </span>
                </div>

                {/* Submit Actions */}
                <div className="flex items-center gap-2">
                  
                  {isStreaming ? (
                    <button
                      onClick={stopGeneration}
                      className="bg-rose-950/40 hover:bg-rose-950/80 text-rose-400 border border-rose-900/40 text-[10px] font-bold uppercase tracking-wider px-4 py-1.5 rounded flex items-center gap-1.5 transition-all cursor-pointer animate-pulse"
                    >
                      <StopCircle className="h-3.5 w-3.5 text-rose-500" />
                      Stop Generating
                    </button>
                  ) : (
                    <>
                      {activeConversation && activeConversation.messages.length > 2 && (
                        <button
                          onClick={regenerateLastResponse}
                          disabled={loading || applying}
                          className="bg-stone-900 hover:bg-stone-800 text-stone-300 border border-stone-800 text-[10px] font-bold uppercase tracking-wider px-3 py-1.5 rounded flex items-center gap-1.5 transition-all cursor-pointer"
                        >
                          <RefreshCw className="h-3 w-3" />
                          Regenerate
                        </button>
                      )}
                      <button
                        onClick={() => handleSendMessage()}
                        disabled={loading || applying || (!prompt.trim() && attachedFiles.length === 0)}
                        className="bg-amber-500 hover:bg-amber-600 text-stone-950 text-[10px] font-bold uppercase tracking-widest px-5 py-1.5 rounded flex items-center gap-1 transition-all disabled:opacity-40 shadow cursor-pointer font-sans"
                      >
                        <span>Send Command</span>
                        <CornerDownLeft className="h-3 w-3 stroke-[3.5]" />
                      </button>
                    </>
                  )}

                </div>
              </div>
            </div>

          </div>

        </div>

        {/* Collapsible / Floating Developer Previews and Workspace Panel (Right Drawer) */}
        {showDevWorkspace && proposedUpdate && (
          <div className="w-[45%] border-l border-stone-800 flex flex-col shrink-0 bg-stone-950/90 overflow-hidden shadow-2xl relative">
            
            {/* Developer Workspace Header */}
            <div className="px-4 py-3 bg-stone-950 border-b border-stone-800 flex items-center justify-between shrink-0">
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-amber-500 font-sans flex items-center gap-1.5">
                  <Code className="h-4 w-4" />
                  Proposed Developer Workspace
                </h4>
                <p className="text-[9px] text-stone-500 font-mono">
                  Stage modifications, compile code, and test UI responsiveness
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleApplyClick(proposedUpdate)}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white text-[9.5px] font-bold uppercase tracking-widest px-3 py-1.5 rounded shadow flex items-center gap-1 cursor-pointer font-sans"
                >
                  <Check className="h-3 w-3" />
                  Apply Update
                </button>
                <button
                  onClick={() => setShowDevWorkspace(false)}
                  className="text-stone-500 hover:text-stone-300 p-1 rounded hover:bg-stone-900 cursor-pointer"
                >
                  <X className="h-4.5 w-4.5" />
                </button>
              </div>
            </div>

            {/* Local workspace Navigation tabs */}
            <div className="flex border-b border-stone-900 bg-stone-950/40 px-3 py-1 shrink-0 gap-1.5 font-mono text-[9px]">
              <button
                onClick={() => setActiveDevTab('diff')}
                className={`px-3 py-1.5 rounded font-bold uppercase ${
                  activeDevTab === 'diff' ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' : 'text-stone-500 hover:text-stone-300'
                }`}
              >
                1. Code Diffs
              </button>
              <button
                onClick={() => setActiveDevTab('preview')}
                className={`px-3 py-1.5 rounded font-bold uppercase ${
                  activeDevTab === 'preview' ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' : 'text-stone-500 hover:text-stone-300'
                }`}
              >
                2. Visual Previews
              </button>
              <button
                onClick={() => setActiveDevTab('logs')}
                className={`px-3 py-1.5 rounded font-bold uppercase ${
                  activeDevTab === 'logs' ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' : 'text-stone-500 hover:text-stone-300'
                }`}
              >
                3. Compiler Logs
              </button>
              <button
                onClick={() => setActiveDevTab('memory')}
                className={`px-3 py-1.5 rounded font-bold uppercase ${
                  activeDevTab === 'memory' ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' : 'text-stone-500 hover:text-stone-300'
                }`}
              >
                4. Database Model
              </button>
            </div>

            {/* Tab Panels Contents */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">

              {/* TAB 1: CODE FILE DIFFS */}
              {activeDevTab === 'diff' && (
                <div className="space-y-4">
                  {/* File selector buttons */}
                  <div className="space-y-1">
                    <span className="text-[9px] uppercase tracking-wider text-stone-500 font-mono font-bold block">Modified Code Files ({proposedUpdate.filesToChange.length}):</span>
                    <div className="flex flex-wrap gap-1.5">
                      {proposedUpdate.filesToChange.map((file, idx) => (
                        <button
                          key={idx}
                          onClick={() => setSelectedFileIndex(idx)}
                          className={`px-2.5 py-1.5 text-[10.5px] rounded border font-mono flex items-center gap-1.5 transition-all cursor-pointer ${
                            selectedFileIndex === idx
                              ? 'bg-amber-500/15 border-amber-500/40 text-amber-400 font-bold'
                              : 'bg-stone-900/60 border-stone-800 text-stone-500 hover:text-stone-300'
                          }`}
                        >
                          <FileText className="h-3 w-3 shrink-0" />
                          <span>{file.filePath.split('/').pop()}</span>
                          <span className={`text-[7px] px-1 py-0.5 rounded uppercase font-bold font-sans ${
                            file.operation === 'create' ? 'bg-emerald-950/60 text-emerald-400 border border-emerald-900/40' :
                            file.operation === 'delete' ? 'bg-rose-950/60 text-rose-400 border border-rose-900/40' :
                            'bg-amber-950/60 text-amber-400 border border-amber-900/40'
                          }`}>
                            {file.operation}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Active Diff Comparison panel */}
                  {activeChange && (
                    <div className="space-y-2 font-mono text-[10px]">
                      <div className="flex items-center justify-between border-b border-stone-800 pb-1.5">
                        <span className="text-stone-400">File: <strong className="text-stone-200">{activeChange.filePath}</strong></span>
                        <span className="text-[8px] text-stone-500">Unified syntax tree visualization</span>
                      </div>

                      <div className="bg-stone-900 border border-stone-800 rounded overflow-hidden max-h-[350px] overflow-y-auto leading-normal">
                        {activeChange.operation === 'delete' ? (
                          <div className="p-4 text-center text-rose-400 italic font-serif">
                            This file is marked to be completely removed from the workspace.
                          </div>
                        ) : activeChange.operation === 'create' ? (
                          <div className="p-3 bg-emerald-950/5 space-y-1">
                            <span className="text-emerald-500 text-[8px] font-sans font-bold uppercase tracking-wider block border-b border-emerald-900/20 pb-1 mb-2">New File Content Creation:</span>
                            <pre className="text-stone-300 whitespace-pre-wrap overflow-x-auto select-text">
                              {activeChange.fullContent || activeChange.diffAfter}
                            </pre>
                          </div>
                        ) : (
                          <div className="divide-y divide-stone-800 text-[10.5px]">
                            {/* Render Original snippet to remove */}
                            <div className="p-3 bg-rose-950/5 space-y-1">
                              <span className="text-rose-400 text-[8px] font-sans font-bold uppercase tracking-wider block">- Removed Original Code block</span>
                              <pre className="text-stone-450 whitespace-pre-wrap overflow-x-auto text-left leading-tight select-text">
                                {activeChange.diffBefore || '// Purely appending new additions.'}
                              </pre>
                            </div>
                            
                            {/* Render Upgraded proposed replacement */}
                            <div className="p-3 bg-emerald-950/5 space-y-1">
                              <span className="text-emerald-400 text-[8px] font-sans font-bold uppercase tracking-wider block">+ Added Replacement Code block</span>
                              <pre className="text-stone-200 whitespace-pre-wrap overflow-x-auto text-left leading-tight font-medium select-text">
                                {activeChange.diffAfter || '// Purely stripping existing deletions.'}
                              </pre>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Proposal Explanation */}
                  <div className="space-y-1 bg-stone-900/40 p-3 border border-stone-800 rounded">
                    <span className="text-[8px] text-stone-500 font-mono font-bold uppercase block tracking-wider">AI Architectural Justification:</span>
                    <p className="text-stone-300 font-serif leading-relaxed text-[11px]">{proposedUpdate.explanation}</p>
                  </div>
                </div>
              )}

              {/* TAB 2: INTERACTIVE PREVIEW & RESPONSIVE DEVICE FRAMES */}
              {activeDevTab === 'preview' && (
                <div className="space-y-4">
                  
                  {/* Preview controls */}
                  <div className="flex flex-wrap justify-between items-center gap-3 bg-stone-900/60 p-2 border border-stone-800 rounded">
                    {/* Device Frame sizing */}
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => setPreviewDevice('desktop')}
                        className={`p-1.5 rounded transition-all flex items-center gap-1 text-[9px] font-mono font-bold uppercase ${
                          previewDevice === 'desktop' ? 'bg-amber-500 text-stone-950' : 'text-stone-400 hover:text-stone-200'
                        }`}
                        title="Desktop Preview frame"
                      >
                        <Monitor className="h-3 w-3" />
                        <span>Desktop</span>
                      </button>
                      <button
                        onClick={() => setPreviewDevice('tablet')}
                        className={`p-1.5 rounded transition-all flex items-center gap-1 text-[9px] font-mono font-bold uppercase ${
                          previewDevice === 'tablet' ? 'bg-amber-500 text-stone-950' : 'text-stone-400 hover:text-stone-200'
                        }`}
                        title="Tablet Preview frame"
                      >
                        <Tablet className="h-3 w-3" />
                        <span>Tablet</span>
                      </button>
                      <button
                        onClick={() => setPreviewDevice('mobile')}
                        className={`p-1.5 rounded transition-all flex items-center gap-1 text-[9px] font-mono font-bold uppercase ${
                          previewDevice === 'mobile' ? 'bg-amber-500 text-stone-950' : 'text-stone-400 hover:text-stone-200'
                        }`}
                        title="Mobile Preview frame"
                      >
                        <Smartphone className="h-3 w-3" />
                        <span>Mobile</span>
                      </button>
                    </div>

                    {/* View Page Selector */}
                    <div className="flex items-center gap-1 text-[9px] font-mono">
                      <span className="text-stone-500">View Page:</span>
                      <select
                        value={previewPage}
                        onChange={(e: any) => setPreviewPage(e.target.value)}
                        className="bg-stone-950 border border-stone-800 text-amber-400 px-1.5 py-0.5 rounded focus:outline-none"
                      >
                        <option value="home">Homepage Banner</option>
                        <option value="collections">Collections List</option>
                        <option value="product">Product Detail Badge</option>
                        <option value="checkout">Cart & Checkout</option>
                      </select>
                    </div>
                  </div>

                  {/* Device Frame Simulation */}
                  <div className="flex justify-center p-2 bg-[#050505] border border-stone-800 rounded-lg overflow-hidden min-h-[320px]">
                    
                    <div 
                      className={`transition-all duration-300 bg-[#0C0C0C] border rounded-lg overflow-hidden flex flex-col shadow-inner ${
                        previewDevice === 'desktop' ? 'w-full border-stone-800 h-[280px]' :
                        previewDevice === 'tablet' ? 'w-80 border-stone-700 h-[300px]' :
                        'w-56 border-stone-600 h-[320px]'
                      }`}
                    >
                      {/* Simulated Browser Bar */}
                      <div className="bg-stone-900 border-b border-stone-800 px-2 py-1 flex items-center gap-1.5 shrink-0">
                        <div className="flex gap-1">
                          <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />
                          <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                        </div>
                        <div className="flex-1 bg-stone-950 border border-stone-800 rounded px-1.5 py-0.5 text-[8px] text-stone-500 truncate font-mono select-none text-center">
                          https://halbzard.com/{previewPage}
                        </div>
                      </div>

                      {/* Simulated Interactive Website Page Content */}
                      <div className="flex-1 overflow-y-auto p-3 text-stone-300 font-sans leading-relaxed select-none relative">
                        
                        {/* simulated Header */}
                        <div className="flex justify-between items-center border-b border-stone-900 pb-2 mb-3">
                          <span className="text-[10px] font-bold uppercase tracking-widest text-amber-500 font-serif">HALBZARD</span>
                          <div className="flex gap-2 text-[8px] text-stone-500 uppercase tracking-wider">
                            <span>Shop</span>
                            <span>About</span>
                            <span>Cart (1)</span>
                          </div>
                        </div>

                        {/* RENDER SIMULATED HOMEPAGE PAGE */}
                        {previewPage === 'home' && (
                          <div className="space-y-3">
                            
                            {/* Snow Banner simulation based on proposal text */}
                            <div className="border border-amber-900/30 bg-gradient-to-r from-amber-950/20 via-[#121212] to-[#0A0A0A] p-2.5 rounded text-center relative overflow-hidden">
                              <span className="text-[7px] font-bold text-amber-400 tracking-widest uppercase block animate-pulse">Winter Exclusive Event</span>
                              <h4 className="text-[11px] font-serif text-stone-100 font-bold mt-1">30% OFF CLASSIC COATS</h4>
                              <p className="text-[8px] text-stone-400 mt-0.5">Use Code: <strong className="text-amber-500 font-mono">WINTER30</strong> inside checkout</p>
                              <div className="absolute right-2 top-1 text-[7px] text-stone-500">❄️</div>
                            </div>

                            {/* Simulated products banner */}
                            <div className="grid grid-cols-2 gap-2">
                              <div className="bg-stone-900/40 p-2 rounded border border-stone-900">
                                <div className="h-14 bg-stone-800 rounded relative overflow-hidden flex items-center justify-center">
                                  <img src="https://images.unsplash.com/photo-1591047139829-d91aecb6caea?w=100" alt="Jacket" className="object-cover h-full w-full opacity-60" referrerPolicy="no-referrer" />
                                </div>
                                <span className="block text-[8px] font-bold text-stone-300 mt-1.5 truncate">Classic Suede Aviator</span>
                                <span className="block text-[8px] text-amber-500 font-mono font-bold">$120.00</span>
                              </div>
                              <div className="bg-stone-900/40 p-2 rounded border border-stone-900">
                                <div className="h-14 bg-stone-800 rounded relative overflow-hidden flex items-center justify-center">
                                  <img src="https://images.unsplash.com/photo-1578932750294-f5075e85f44a?w=100" alt="Hoodie" className="object-cover h-full w-full opacity-60" referrerPolicy="no-referrer" />
                                </div>
                                <span className="block text-[8px] font-bold text-stone-300 mt-1.5 truncate">Organic Heavy Hoodie</span>
                                <span className="block text-[8px] text-amber-500 font-mono font-bold">$55.00</span>
                              </div>
                            </div>
                          </div>
                        )}

                        {/* RENDER SIMULATED COLLECTIONS VIEW */}
                        {previewPage === 'collections' && (
                          <div className="space-y-3">
                            <div className="flex gap-2">
                              {/* Left sidebar filters */}
                              <div className="w-1/3 bg-[#0a0a0a] border border-stone-900 p-2 rounded space-y-2 shrink-0">
                                <span className="text-[7px] uppercase font-bold text-stone-500 block">Brands</span>
                                <div className="space-y-1 text-[7px] text-stone-400">
                                  <label className="flex items-center gap-1 font-bold text-amber-500">
                                    <input type="checkbox" defaultChecked className="accent-amber-500 shrink-0" />
                                    <span>Zara Premium</span>
                                  </label>
                                  <label className="flex items-center gap-1">
                                    <input type="checkbox" className="accent-amber-500 shrink-0" />
                                    <span>Levi's Heritage</span>
                                  </label>
                                  <label className="flex items-center gap-1">
                                    <input type="checkbox" className="accent-amber-500 shrink-0" />
                                    <span>Halbzard Gold</span>
                                  </label>
                                </div>
                              </div>

                              {/* Products List */}
                              <div className="flex-1 space-y-2">
                                <span className="text-[8px] uppercase tracking-wider text-stone-500 block">Collections &gt; Active Filters</span>
                                <div className="bg-stone-900/40 p-2 rounded border border-stone-900 flex gap-2 items-center">
                                  <div className="h-8 w-8 bg-stone-800 rounded overflow-hidden shrink-0">
                                    <img src="https://images.unsplash.com/photo-1591047139829-d91aecb6caea?w=100" alt="Jacket" className="object-cover h-full w-full" referrerPolicy="no-referrer" />
                                  </div>
                                  <div className="min-w-0 flex-1">
                                    <span className="block text-[8px] font-bold text-stone-300 truncate">Classic Suede Aviator Jacket</span>
                                    <span className="block text-[7px] text-stone-500">Brand: Zara Premium</span>
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>
                        )}

                        {/* RENDER SIMULATED PRODUCT DETAIL BADGE/WISHLIST PAGE */}
                        {previewPage === 'product' && (
                          <div className="space-y-3">
                            <div className="flex gap-3">
                              {/* Product main Image */}
                              <div className="w-1/3 h-24 bg-stone-900 rounded relative overflow-hidden shrink-0">
                                <img src="https://images.unsplash.com/photo-1591047139829-d91aecb6caea?w=200" alt="Jacket" className="object-cover h-full w-full" referrerPolicy="no-referrer" />
                              </div>

                              {/* Details */}
                              <div className="flex-1 space-y-1.5 min-w-0">
                                <span className="text-[7px] text-stone-500 uppercase">Premium Jackets</span>
                                <h4 className="text-[10px] font-serif font-bold text-stone-200 leading-tight">Classic Suede Aviator Jacket</h4>
                                <span className="text-[9px] text-amber-500 font-mono font-bold block">$120.00</span>
                                
                                {/* Gold COD badge next to checkout option */}
                                <div className="border border-amber-900/50 bg-amber-950/20 px-1.5 py-1 rounded flex items-center gap-1 shrink-0 text-[7.5px] text-amber-400">
                                  <Check className="h-2.5 w-2.5 shrink-0" />
                                  <span>Cash on Delivery Available</span>
                                </div>

                                {/* Purchase buttons and Wishlist floating heart */}
                                <div className="flex gap-1 pt-1">
                                  <button className="flex-1 bg-amber-500 text-stone-950 text-[8px] font-bold uppercase tracking-wider py-1 rounded shrink-0">
                                    Add to Cart
                                  </button>
                                  
                                  {/* Golden heartbeat wishlist */}
                                  <button className="p-1 border border-amber-900/50 bg-stone-950 rounded text-amber-400 hover:bg-amber-950/20 flex items-center justify-center shrink-0">
                                    ❤️
                                  </button>
                                </div>
                              </div>
                            </div>

                            {/* Customer Review Section simulation */}
                            <div className="border-t border-stone-900 pt-2 space-y-2">
                              <span className="text-[8px] uppercase tracking-wider text-stone-500 font-bold block">Verified Customer Reviews</span>
                              <div className="bg-stone-950 p-2 border border-stone-900 rounded text-[8px] space-y-1.5">
                                <div className="flex justify-between items-center text-[7.5px]">
                                  <strong className="text-stone-300">Shwan S. (Sulaymaniyah)</strong>
                                  <span className="text-amber-500">★★★★★</span>
                                </div>
                                <p className="text-stone-400 font-serif leading-tight">
                                  Perfect heavy leather cut. Highly insulated interior lining. Fast transport to Erbil inside 48 hours!
                                </p>
                              </div>
                            </div>
                          </div>
                        )}

                        {/* RENDER SIMULATED CART & CHECKOUT PAGE */}
                        {previewPage === 'checkout' && (
                          <div className="space-y-3">
                            <h4 className="text-[9px] uppercase tracking-widest text-stone-400 font-sans font-bold border-b border-stone-900 pb-1">Secured Checkout</h4>
                            <div className="space-y-2 text-[8px] text-stone-400 leading-tight">
                              
                              {/* Order Summary */}
                              <div className="bg-stone-950 p-2 rounded border border-stone-900 divide-y divide-stone-900">
                                <div className="flex justify-between py-1 font-bold">
                                  <span>Classic Suede Aviator Jacket</span>
                                  <span className="font-mono text-stone-300">$120.00</span>
                                </div>
                                <div className="flex justify-between py-1 font-serif text-amber-400">
                                  <span>Applied Coupon Code: WINTER30</span>
                                  <span className="font-mono">-$36.00</span>
                                </div>
                              </div>

                              {/* Shipping Erbil Options */}
                              <div className="bg-stone-900/40 p-2 rounded border border-stone-900 space-y-1">
                                <span className="font-bold text-stone-300 uppercase block text-[7.5px]">Shipping Location:</span>
                                <div className="flex justify-between items-center bg-stone-950 p-1 rounded border border-stone-800 text-stone-300 font-bold">
                                  <span>Erbil Capital Delivery</span>
                                  <span className="font-mono text-amber-500">$5.00 (Flat)</span>
                                </div>
                              </div>

                              {/* Final pricing */}
                              <div className="flex justify-between items-center pt-1 border-t border-stone-900 font-bold">
                                <span className="uppercase text-[8.5px]">Total to Pay:</span>
                                <span className="text-[10px] text-amber-500 font-mono">$89.00 USD</span>
                              </div>
                            </div>
                          </div>
                        )}

                      </div>
                    </div>

                  </div>
                  <span className="text-[9px] text-stone-500 font-serif block text-center italic leading-none">
                    *Visual simulations are rendered based on predicted natural language triggers inside applied code modifications.
                  </span>
                </div>
              )}

              {/* TAB 3: COMPILATION LOGS AND PIPELINE */}
              {activeDevTab === 'logs' && (
                <div className="space-y-3">
                  <div className="flex justify-between items-center border-b border-stone-800 pb-1.5 shrink-0">
                    <span className="text-[9px] uppercase tracking-wider text-stone-500 font-mono font-bold flex items-center gap-1">
                      <Layers className="h-3.5 w-3.5" />
                      TypeScript tsc Compilation logs
                    </span>
                    <button 
                      onClick={fetchAIStates}
                      className="p-1 rounded hover:bg-stone-900 text-stone-500 hover:text-amber-500 transition-all cursor-pointer"
                      title="Refresh system logs"
                    >
                      <RefreshCw className="h-3 w-3" />
                    </button>
                  </div>

                  {/* Terminal log window */}
                  <div className="bg-[#050505] text-stone-300 border border-stone-800 rounded-lg p-3.5 font-mono text-[9.5px] leading-relaxed min-h-[160px] max-h-[300px] overflow-y-auto select-text whitespace-pre-wrap">
                    {compilationLogs ? (
                      <div>
                        <span className="text-amber-400 uppercase font-bold block text-[8px] mb-2 font-sans border-b border-stone-800 pb-1">
                          Console log output logs:
                        </span>
                        {compilationLogs}
                      </div>
                    ) : (
                      <div className="text-stone-600 italic font-serif text-center py-10 leading-none">
                        No active compilation runs recorded. Staged modifications will trigger verification automatically.
                      </div>
                    )}
                  </div>

                  {/* Operational Timeline events */}
                  <div className="space-y-2">
                    <span className="text-[9px] uppercase tracking-wider text-stone-500 font-mono font-bold block">Recent Activity timeline logs:</span>
                    <div className="space-y-2 max-h-40 overflow-y-auto pr-1 text-[10px]">
                      {activityLogs.map(log => (
                        <div key={log.id} className="border-b border-stone-900 pb-1.5 last:border-0 last:pb-0 space-y-0.5">
                          <div className="flex justify-between items-center text-[9px]">
                            <strong className="text-stone-300">{log.adminName}</strong>
                            <span className={`px-1 rounded text-[8px] font-mono font-bold uppercase ${
                              log.status === 'Applied' ? 'bg-emerald-950/40 text-emerald-400 border border-emerald-900/30' :
                              log.status === 'Rolled Back' ? 'bg-blue-950/40 text-blue-400 border border-blue-900/30' :
                              log.status === 'Failed' ? 'bg-rose-950/40 text-rose-400 border border-rose-900/30' :
                              'bg-stone-800 text-stone-400'
                            }`}>
                              {log.status}
                            </span>
                          </div>
                          <p className="text-stone-500 font-serif leading-tight italic truncate">
                            &quot;{log.prompt}&quot;
                          </p>
                          <div className="flex justify-between items-center text-[8px] text-stone-600 font-mono">
                            <span>Version: {log.version}</span>
                            <span>{new Date(log.timestamp).toLocaleTimeString()}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                </div>
              )}

              {/* TAB 4: PROJECT DATABASE SCHEMA & MEMORY PROFILE */}
              {activeDevTab === 'memory' && (
                <div className="space-y-4">
                  <div className="border-b border-stone-800 pb-1.5 shrink-0">
                    <span className="text-[9px] uppercase tracking-wider text-stone-500 font-mono font-bold block">Developer Schema Profile</span>
                  </div>

                  <div className="space-y-3.5 text-[10px] leading-relaxed">
                    <div className="bg-stone-900/40 p-2.5 rounded border border-stone-800 space-y-1.5">
                      <span className="font-bold text-amber-500 uppercase tracking-widest font-mono text-[9px]">Category ID Collections</span>
                      <p className="text-stone-400 font-serif leading-tight">
                        Used to bind catalog listings. Managed in database simulator.
                      </p>
                      <ul className="list-disc list-inside text-stone-300 font-mono text-[9px] space-y-0.5">
                        <li>'cat-men-tops' (Men's Tops)</li>
                        <li>'cat-women-dresses' (Women's Dresses)</li>
                        <li>'cat-jackets' (Jackets & Coats)</li>
                        <li>'cat-accessories' (Accessories)</li>
                      </ul>
                    </div>

                    <div className="bg-stone-900/40 p-2.5 rounded border border-stone-800 space-y-1.5">
                      <span className="font-bold text-amber-500 uppercase tracking-widest font-mono text-[9px]">Database Schema (Drizzle Simulated)</span>
                      <p className="text-stone-400 font-serif leading-tight">
                        Critical model tables inside the simulated datastore:
                      </p>
                      <ul className="list-disc list-inside text-stone-300 font-mono text-[9px] space-y-0.5">
                        <li><strong>profiles</strong>: id, email, full_name, is_admin, password_hash</li>
                        <li><strong>products</strong>: id, category_id, name_en, name_ku, price_usd, stock_quantity</li>
                        <li><strong>coupons</strong>: id, code, discount_percent, max_redemptions</li>
                        <li><strong>orders</strong>: id, total_amount, applied_coupon_id, status</li>
                      </ul>
                    </div>

                    <div className="bg-stone-900/40 p-2.5 rounded border border-stone-800 space-y-1.5">
                      <span className="font-bold text-amber-500 uppercase tracking-widest font-mono text-[9px]">Design Alignment Tokens</span>
                      <p className="text-stone-400 font-serif leading-tight">
                        Rules applied to keep UI outputs aligned with Halbzard Dark Luxury atmosphere:
                      </p>
                      <ul className="list-disc list-inside text-stone-300 text-[9px] font-serif space-y-0.5">
                        <li>Card outlines: 1px border styled in charcoal tones (#1e1b15)</li>
                        <li>Pills/Chips corner roundness: capped strictly at 12–16px</li>
                        <li>Font family pairings: Space Grotesk / Inter</li>
                        <li>Action button colors: Champagne Gold (#C8AA65) accents</li>
                      </ul>
                    </div>
                  </div>
                </div>
              )}

            </div>
          </div>
        )}

      </div>

      {/* Confirmation Password Verification overlay modal */}
      {showConfirmModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-stone-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-stone-900 border border-stone-800 max-w-md w-full p-5 shadow-2xl space-y-4 rounded-lg">
            
            <div className="flex items-center gap-3 border-b border-stone-800 pb-3">
              <div className="h-9 w-9 rounded-full bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400 shrink-0">
                <ShieldAlert className="h-4.5 w-4.5" />
              </div>
              <div>
                <h3 className="text-xs font-bold uppercase tracking-widest text-stone-200 font-sans">
                  Administrative Confirmation
                </h3>
                <p className="text-[9px] text-stone-500 font-mono leading-none">
                  Super Admin role authentication and authorization required.
                </p>
              </div>
            </div>

            <div className="space-y-2.5 text-[10.5px] leading-relaxed text-stone-400 font-serif">
              <p>
                You are about to modify core source files of the Halbzard Premium application.
              </p>
              <ul className="list-disc list-inside text-stone-300 font-mono text-[9.5px] space-y-0.5">
                <li>File changes: {proposedUpdate?.filesToChange.map(f => f.filePath.split('/').pop()).join(', ')}</li>
                <li>System version upgrade: {systemVersion} &rarr; {proposedUpdate?.newVersion || systemVersion}</li>
                <li>Safe state backup snapshot: <strong className="text-emerald-500">Auto-injecting</strong></li>
              </ul>
              <p className="text-[9px] text-amber-500/85 italic flex items-start gap-1">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                <span>WARNING: Modifying application scripts compiles the app and hot-reloads Express. Please confirm you are the authorized Super Admin.</span>
              </p>
            </div>

            <div className="space-y-1.5 pt-1">
              <label className="text-[9px] text-stone-500 uppercase font-bold font-mono tracking-wider flex items-center gap-1 leading-none">
                <Key className="h-3 w-3 text-amber-500" />
                Super Admin Password Confirmation
              </label>
              <input
                type="password"
                value={adminPassword}
                onChange={(e) => setAdminPassword(e.target.value)}
                placeholder="Enter password (e.g. AKAM01ENG_@#$%)"
                className="w-full border border-stone-800 bg-stone-950 p-2.5 text-xs font-mono text-stone-100 placeholder-stone-600 focus:outline-none focus:border-amber-900/60 rounded"
              />
              {passwordError && (
                <span className="text-[9px] font-mono text-rose-500 block">{passwordError}</span>
              )}
            </div>

            <div className="flex gap-2 justify-end border-t border-stone-800 pt-3">
              <button
                onClick={() => setShowConfirmModal(false)}
                className="px-4 py-2 text-[9px] font-bold uppercase tracking-widest border border-stone-800 hover:bg-stone-800/60 text-stone-400 rounded transition-all cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmApply}
                className="bg-emerald-600 hover:bg-emerald-700 text-white text-[9px] font-bold uppercase tracking-widest px-4 py-2 rounded shadow transition-all cursor-pointer"
              >
                Confirm & Apply Update
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
