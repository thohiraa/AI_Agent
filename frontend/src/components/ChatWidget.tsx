import React, { useState, useRef, useEffect } from 'react'
import { apiCall } from '../api'
import { Send, History as HistoryIcon, X } from 'lucide-react'

import FileIngestionCard from './FileIngestionCard'
import SectionSelectionCard from './SectionSelectionCard'
import ColumnMappingTable from './ColumnMappingTable'
import SharePointConfigCard from './SharePointConfigCard'
import ListValidationCard from './ListValidationCard'
import PreImportReviewCard from './PreImportReviewCard'
import ImportProgressCard from './ImportProgressCard'
import CompletionReportCard from './CompletionReportCard'
import HistoryPanel from './HistoryPanel'

type MessageType = 'text' | 'wizard_1' | 'wizard_2' | 'wizard_3' | 'wizard_4' | 'wizard_5' | 'wizard_6' | 'wizard_7' | 'wizard_8';

interface Message {
  id: string;
  sender: 'user' | 'bot';
  type: MessageType;
  text?: string;
  runId?: string;
  listName?: string;
  completed?: boolean;
}

export default function ChatWidget() {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'init',
      sender: 'bot',
      type: 'text',
      text: "Hello! I'm the ShareSync assistant. I can help you migrate spreadsheet data to SharePoint lists. Upload a file or ask me anything about the migration process."
    },
    {
      id: 'init-upload',
      sender: 'bot',
      type: 'wizard_1'
    }
  ]);
  const [input, setInput] = useState('');
  const [showHistory, setShowHistory] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, showHistory]);

  const handleSend = async () => {
    if (!input.trim()) return;
    const userMsg: Message = { id: Date.now().toString(), sender: 'user', type: 'text', text: input };
    setMessages(prev => [...prev, userMsg]);
    setInput('');

    try {
      const response = await apiCall('/chat', { message: userMsg.text });
      const botMsg: Message = { id: (Date.now() + 1).toString(), sender: 'bot', type: 'text', text: response.reply };
      setMessages(prev => [...prev, botMsg]);

      if (response.trigger_wizard) {
        startWizard();
      }
    } catch (error: any) {
      const errorMsg: Message = { id: (Date.now() + 1).toString(), sender: 'bot', type: 'text', text: 'Sorry, I encountered an error: ' + error.message };
      setMessages(prev => [...prev, errorMsg]);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const startWizard = () => {
    setMessages(prev => [...prev, {
      id: Date.now().toString(),
      sender: 'bot',
      type: 'wizard_1',
    }]);
  };

  const completeStep = (messageId: string, summaryText: string, nextStepMsg?: Message) => {
    setMessages(prev => {
      const updated = prev.map(msg => 
        msg.id === messageId ? { ...msg, completed: true, text: summaryText, type: 'text' as MessageType } : msg
      );
      if (nextStepMsg) {
        return [...updated, nextStepMsg];
      } else {
        // Appends a new drag & drop area to allow another import
        return [...updated, {
          id: Date.now().toString(),
          sender: 'bot',
          type: 'wizard_1' as MessageType
        }];
      }
      return updated;
    });
  };

  const cancelWizard = (messageId: string) => {
    setMessages(prev => {
      const updated = prev.map(msg => 
        msg.id === messageId ? { ...msg, completed: true, text: '❌ Migration step cancelled.', type: 'text' as MessageType } : msg
      );
      return [...updated, {
        id: Date.now().toString(),
        sender: 'bot',
        type: 'text' as MessageType,
        text: 'Migration wizard cancelled. How else can I help you?'
      }, {
        id: (Date.now() + 1).toString(),
        sender: 'bot',
        type: 'wizard_1' as MessageType
      }];
    });
  };

  const handleGoBack = (messageId: string, targetStep: number, runId: string, endpoint: string) => {
    apiCall(`/sharesync/go-back/${runId}/${endpoint}`).then(() => {
      setMessages(prev => {
        // Mark current as cancelled
        const updated = prev.map(msg => 
          msg.id === messageId ? { ...msg, completed: true, text: '↩️ Went back to previous step.', type: 'text' as MessageType } : msg
        );
        // Add new step
        const stepType = `wizard_${targetStep}` as MessageType;
        return [...updated, {
          id: Date.now().toString(),
          sender: 'bot',
          type: stepType,
          runId: runId
        }];
      });
    }).catch(console.error);
  };

  return (
    <div className="chat-widget">
      <div className="chat-header">
        <button className="icon-btn history-toggle" onClick={() => setShowHistory(true)} title="History">
          <HistoryIcon size={20} color="white" />
        </button>
        <h2>ShareSync Assistant</h2>
        <div style={{ width: 36 }}></div> {/* Spacer for centering */}
      </div>

      <div className="chat-body">
        <div className={`history-side-panel ${showHistory ? 'open' : ''}`}>
          <div className="history-side-header">
            <h3>Upload History</h3>
            <button className="icon-btn" onClick={() => setShowHistory(false)} title="Close History">
              <X size={20} />
            </button>
          </div>
          <div className="history-side-content">
            {showHistory && <HistoryPanel />}
          </div>
        </div>

        <div className="messages">
            {messages.map(msg => (
              <div key={msg.id} className={`message ${msg.sender} ${msg.type === 'wizard_1' ? 'upload-message' : ''}`}>
                {msg.type === 'text' && (
                  <div className="bubble">{msg.text}</div>
                )}
                {msg.type === 'wizard_1' && !msg.completed && (
                  <FileIngestionCard 
                    onNext={(runId) => completeStep(msg.id, '✅ File ingested successfully.', { id: Date.now().toString(), sender: 'bot', type: 'wizard_2', runId })} 
                    onCancel={() => cancelWizard(msg.id)} 
                  />
                )}
                {msg.type === 'wizard_2' && !msg.completed && (
                  <SectionSelectionCard 
                    runId={msg.runId!} 
                    onNext={() => completeStep(msg.id, '✅ Strategy selected.', { id: Date.now().toString(), sender: 'bot', type: 'wizard_3', runId: msg.runId })} 
                    onCancel={() => cancelWizard(msg.id)} 
                  />
                )}
                {msg.type === 'wizard_3' && !msg.completed && (
                  <ColumnMappingTable 
                    runId={msg.runId!} 
                    onNext={() => completeStep(msg.id, '✅ Columns confirmed.', { id: Date.now().toString(), sender: 'bot', type: 'wizard_4', runId: msg.runId })} 
                    onCancel={() => cancelWizard(msg.id)} 
                  />
                )}
                {msg.type === 'wizard_4' && !msg.completed && (
                  <SharePointConfigCard 
                    runId={msg.runId!} 
                    onNext={(listName) => completeStep(msg.id, `✅ Connected to SharePoint list: ${listName}.`, { id: Date.now().toString(), sender: 'bot', type: 'wizard_5', runId: msg.runId, listName })} 
                    onCancel={() => cancelWizard(msg.id)} 
                  />
                )}
                {msg.type === 'wizard_5' && !msg.completed && (
                  <ListValidationCard 
                    runId={msg.runId!} 
                    listName={msg.listName!}
                    onNext={() => completeStep(msg.id, '✅ List validated.', { id: Date.now().toString(), sender: 'bot', type: 'wizard_6', runId: msg.runId })} 
                    onCancel={() => cancelWizard(msg.id)} 
                  />
                )}
                {msg.type === 'wizard_6' && !msg.completed && (
                  <PreImportReviewCard 
                    runId={msg.runId!} 
                    onNext={() => completeStep(msg.id, '✅ Import confirmed. GO!', { id: Date.now().toString(), sender: 'bot', type: 'wizard_7', runId: msg.runId })} 
                    onCancel={() => cancelWizard(msg.id)} 
                    onGoBack={(step, endpoint) => handleGoBack(msg.id, step, msg.runId!, endpoint)}
                  />
                )}
                {msg.type === 'wizard_7' && !msg.completed && (
                  <ImportProgressCard 
                    runId={msg.runId!} 
                    onNext={() => completeStep(msg.id, '✅ Import execution completed.', { id: Date.now().toString(), sender: 'bot', type: 'wizard_8', runId: msg.runId })} 
                    onCancel={() => cancelWizard(msg.id)} 
                  />
                )}
                {msg.type === 'wizard_8' && !msg.completed && (
                  <CompletionReportCard 
                    runId={msg.runId!} 
                    onComplete={() => completeStep(msg.id, '✅ Migration workflow finished. Reports generated.')} 
                  />
                )}
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>
      </div>

      <div className="chat-footer">
        <div className="input-area">
          <input
            type="text"
            placeholder="Type a message..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={false}
          />
          <button onClick={handleSend} className="icon-btn" disabled={!input.trim()}>
            <Send size={20} />
          </button>
        </div>
      </div>
    </div>
  );
}
