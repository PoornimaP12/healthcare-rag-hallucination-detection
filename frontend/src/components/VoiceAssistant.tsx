'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  MicrophoneIcon,
  StopIcon,
  SpeakerWaveIcon,
  PauseIcon,
  PlayIcon,
  XCircleIcon,
  InformationCircleIcon,
  ExclamationTriangleIcon,
} from '@heroicons/react/24/outline';

interface VoiceInputProps {
  onTranscriptReady: (transcript: string) => void;
  disabled?: boolean;
}

interface VoiceOutputProps {
  textToRead: string;
  disabled?: boolean;
}

// ---------------------------------------------------------------------------
// 1. Voice Input (Speech-to-Text via Web Speech API)
// ---------------------------------------------------------------------------
export function VoiceInput({ onTranscriptReady, disabled = false }: VoiceInputProps) {
  const [isListening, setIsListening] = useState<boolean>(false);
  const [interimTranscript, setInterimTranscript] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [supported, setSupported] = useState<boolean>(true);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    // Check Web Speech API support
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setSupported(false);
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.lang = 'en-US';

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      recognition.onresult = (event: any) => {
        let finalTranscript = '';
        let interim = '';

        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            finalTranscript += event.results[i][0].transcript;
          } else {
            interim += event.results[i][0].transcript;
          }
        }

        if (finalTranscript) {
          setInterimTranscript('');
          setIsListening(false);
          onTranscriptReady(finalTranscript.trim());
        } else {
          setInterimTranscript(interim);
        }
      };

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      recognition.onerror = (event: any) => {
        console.warn('Speech recognition error:', event.error);
        if (event.error === 'not-allowed') {
          setErrorMsg('Microphone access was denied. Please allow microphone permissions in your browser settings.');
        } else if (event.error === 'no-speech') {
          setErrorMsg('No speech detected. Please speak closer to your microphone.');
        } else {
          setErrorMsg(`Voice input error (${event.error}). Please try again or type your question.`);
        }
        setIsListening(false);
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
    } catch (err) {
      console.error('Failed to initialize speech recognition:', err);
      setSupported(false);
    }

    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // ignore
        }
      }
    };
  }, [onTranscriptReady]);

  const toggleListen = () => {
    setErrorMsg(null);
    if (!supported) {
      setErrorMsg('Web Speech API is not supported in this browser. Please use Google Chrome, Edge, or Safari.');
      return;
    }

    if (isListening) {
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore
      }
      setIsListening(false);
    } else {
      try {
        setInterimTranscript('');
        recognitionRef.current?.start();
        setIsListening(true);
      } catch (err) {
        console.error('Failed to start recognition:', err);
        setErrorMsg('Microphone is busy or inaccessible.');
        setIsListening(false);
      }
    }
  };

  return (
    <div className="relative inline-block">
      <button
        type="button"
        onClick={toggleListen}
        disabled={disabled}
        title={isListening ? 'Click to stop listening' : 'Speak clinical question'}
        className={`p-2.5 rounded-lg border transition-all flex items-center gap-1.5 text-xs font-mono select-none ${
          isListening
            ? 'bg-rose-950/80 border-rose-500 text-rose-300 animate-pulse shadow-lg shadow-rose-950/50'
            : 'bg-[#111827] border-[#1e2d45] hover:border-cyan-500/50 text-gray-300 hover:text-cyan-300'
        } ${disabled ? 'opacity-40 cursor-not-allowed' : ''}`}
      >
        {isListening ? (
          <>
            <StopIcon className="w-4 h-4 text-rose-400" />
            <span className="text-[11px] font-bold">Listening...</span>
          </>
        ) : (
          <>
            <MicrophoneIcon className="w-4 h-4 text-cyan-400" />
            <span className="text-[11px] hidden sm:inline">Voice Input</span>
          </>
        )}
      </button>

      {/* Interim Live Transcript Overlay */}
      {isListening && interimTranscript && (
        <div className="absolute left-0 top-12 z-50 w-72 p-3 rounded-lg bg-[#0d1526] border border-cyan-500/50 text-cyan-200 text-xs shadow-xl backdrop-blur-md">
          <div className="text-[10px] text-gray-400 font-mono mb-1">Hearing:</div>
          <div className="italic">&ldquo;{interimTranscript}&rdquo;</div>
        </div>
      )}

      {/* Error / Permission Notice */}
      {errorMsg && (
        <div className="absolute left-0 top-12 z-50 w-80 p-3 rounded-lg bg-rose-950 border border-rose-500/70 text-rose-200 text-xs shadow-xl flex items-start gap-2">
          <ExclamationTriangleIcon className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p>{errorMsg}</p>
            <button
              type="button"
              onClick={() => setErrorMsg(null)}
              className="text-[10px] text-gray-400 hover:text-white underline"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// 2. Voice Output (Text-to-Speech via SpeechSynthesis)
// ---------------------------------------------------------------------------
export function VoiceOutput({ textToRead, disabled = false }: VoiceOutputProps) {
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [rate, setRate] = useState<number>(1.0);
  const [supported, setSupported] = useState<boolean>(true);

  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setSupported(false);
    }

    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const cleanTextForSpeech = (raw: string): string => {
    // Strip markdown formatting, symbols, brackets for pleasant medical audio reading
    return raw
      .replace(/\[\^?\d+\]/g, '') // remove citations like [1]
      .replace(/[#*_~`]/g, '')     // remove markdown styling characters
      .replace(/---+/g, '')        // remove horizontal rules
      .trim();
  };

  const handleSpeak = () => {
    if (!supported || !textToRead) return;

    if (isPaused) {
      window.speechSynthesis.resume();
      setIsPaused(false);
      setIsPlaying(true);
      return;
    }

    window.speechSynthesis.cancel();

    const spokenText = cleanTextForSpeech(textToRead);
    const utterance = new SpeechSynthesisUtterance(spokenText);
    utterance.rate = rate;
    utterance.pitch = 1.0;
    utterance.lang = 'en-US';

    utterance.onstart = () => {
      setIsPlaying(true);
      setIsPaused(false);
    };

    utterance.onend = () => {
      setIsPlaying(false);
      setIsPaused(false);
    };

    utterance.onerror = (e) => {
      console.warn('SpeechSynthesis error:', e);
      setIsPlaying(false);
      setIsPaused(false);
    };

    window.speechSynthesis.speak(utterance);
  };

  const handlePause = () => {
    if (window.speechSynthesis.speaking && !window.speechSynthesis.paused) {
      window.speechSynthesis.pause();
      setIsPaused(true);
    }
  };

  const handleStop = () => {
    window.speechSynthesis.cancel();
    setIsPlaying(false);
    setIsPaused(false);
  };

  if (!supported) return null;

  return (
    <div className="flex items-center gap-2">
      {!isPlaying ? (
        <button
          type="button"
          onClick={handleSpeak}
          disabled={disabled || !textToRead}
          className="px-3 py-1.5 rounded-lg bg-[#111827] hover:bg-[#1a2235] border border-[#1e2d45] hover:border-cyan-500/50 text-cyan-300 text-xs font-mono font-medium transition-all flex items-center gap-1.5 select-none disabled:opacity-40"
          title="Read final verified response aloud"
        >
          <SpeakerWaveIcon className="w-4 h-4 text-cyan-400" />
          <span>Listen</span>
        </button>
      ) : (
        <div className="flex items-center gap-1.5 bg-[#111827] border border-cyan-500/40 rounded-lg p-1">
          {isPaused ? (
            <button
              type="button"
              onClick={handleSpeak}
              className="p-1 rounded hover:bg-cyan-950 text-cyan-300"
              title="Resume reading"
            >
              <PlayIcon className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handlePause}
              className="p-1 rounded hover:bg-cyan-950 text-amber-300"
              title="Pause reading"
            >
              <PauseIcon className="w-4 h-4" />
            </button>
          )}

          <button
            type="button"
            onClick={handleStop}
            className="p-1 rounded hover:bg-rose-950 text-rose-400"
            title="Stop reading"
          >
            <StopIcon className="w-4 h-4" />
          </button>

          {/* Speed selector */}
          <select
            value={rate}
            onChange={(e) => {
              const newRate = parseFloat(e.target.value);
              setRate(newRate);
              if (isPlaying) {
                handleStop();
              }
            }}
            className="bg-[#0a0f1e] text-[10px] font-mono text-gray-300 border border-[#1e2d45] rounded px-1.5 py-0.5 focus:outline-none"
            title="Speech speed"
          >
            <option value="0.8">0.8x</option>
            <option value="1.0">1.0x</option>
            <option value="1.2">1.2x</option>
            <option value="1.5">1.5x</option>
          </select>
        </div>
      )}
    </div>
  );
}
