import React, { useState } from 'react';
import { useAppStore } from '../store/useAppStore';
import { Mic, Volume2, X, ArrowRight, CheckCircle2, Sparkles } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { apiClient } from '../api/client';

export const VoiceAssistantModal: React.FC = () => {
  const { isVoiceOpen, setVoiceOpen, lang, t, showNotification } = useAppStore();
  const navigate = useNavigate();

  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [responseMsg, setResponseMsg] = useState('');
  const [extractedData, setExtractedData] = useState<any>(null);
  const [actionUrl, setActionUrl] = useState<string | null>(null);

  const speakText = (text: string) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = lang === 'te' ? 'te-IN' : 'en-IN';
      utterance.rate = 0.95;
      window.speechSynthesis.speak(utterance);
    }
  };

  const handleStartListening = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      const sample = lang === 'te' ? 'నాకు 200 కేజీల టమాటాలు అమ్మాలి' : 'I want to sell 200 kg tomatoes';
      handleProcessVoice(sample);
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.lang = lang === 'te' ? 'te-IN' : 'en-IN';
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;

      recognition.onstart = () => {
        setIsListening(true);
        setTranscript('');
      };

      recognition.onresult = (event: any) => {
        const text = event.results[0][0].transcript;
        setTranscript(text);
        setIsListening(false);
        handleProcessVoice(text);
      };

      recognition.onerror = () => {
        setIsListening(false);
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognition.start();
    } catch {
      setIsListening(false);
      handleProcessVoice(lang === 'te' ? 'నాకు 200 కేజీల టమాటాలు అమ్మాలి' : 'I want to sell 200 kg tomatoes');
    }
  };

  const handleProcessVoice = async (spokenText: string) => {
    setTranscript(spokenText);
    try {
      const res = await apiClient.post('/voice/parse', {
        transcript: spokenText,
        language: lang
      });
      const data = res.data;
      setExtractedData(data);
      const spokenFeedback = lang === 'te' ? data.confirmation_message_te : data.confirmation_message_en;
      setResponseMsg(spokenFeedback);
      setActionUrl(data.suggested_action_url);
      speakText(spokenFeedback);
    } catch {
      const fallback = lang === 'te' ? 'సమాచారం నమోదైంది.' : 'Understood your request.';
      setResponseMsg(fallback);
      speakText(fallback);
    }
  };

  if (!isVoiceOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="bg-white w-full max-w-md rounded-lg shadow-xl overflow-hidden border border-neutral-300">
        {/* Header */}
        <div className="bg-black text-white px-4 py-3 flex items-center justify-between border-b border-neutral-800">
          <div className="flex items-center space-x-2">
            <Mic className="w-4 h-4 text-white" />
            <h3 className="font-bold text-xs sm:text-sm">{t.common.voiceAssist}</h3>
          </div>
          <button
            onClick={() => setVoiceOpen(false)}
            className="p-1 rounded text-neutral-400 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-5 text-center space-y-4 text-xs">
          <p className="text-neutral-500 font-mono text-[11px]">
            {t.common.speakPrompt}
          </p>

          {/* Large Interactive Mic Orb (Pure Monochrome) */}
          <div className="flex justify-center py-2">
            <button
              onClick={handleStartListening}
              className={`w-20 h-20 rounded-full flex items-center justify-center transition shadow-lg active:scale-95 border-2 ${
                isListening
                  ? 'bg-neutral-900 border-black text-white animate-pulse'
                  : 'bg-black border-neutral-800 text-white hover:bg-neutral-800'
              }`}
            >
              <Mic className="w-8 h-8 text-white" />
            </button>
          </div>

          <p className="font-mono text-neutral-600">
            {isListening
              ? lang === 'te' ? 'వింటున్నాము... మాట్లాడండి' : 'Listening... Speak now'
              : lang === 'te' ? 'మాట్లాడటానికి బటన్ నొక్కండి' : 'Tap to speak'}
          </p>

          {/* Transcript Display */}
          {transcript && (
            <div className="bg-neutral-50 border border-neutral-200 rounded p-2.5 text-left font-mono">
              <span className="text-[10px] text-neutral-400 block uppercase">
                {lang === 'te' ? 'మీరు చెప్పినది' : 'You said'}:
              </span>
              <p className="font-bold text-black text-xs mt-0.5 font-sans">"{transcript}"</p>
            </div>
          )}

          {/* Assistant Response Box */}
          {responseMsg && (
            <div className="bg-neutral-50 border border-neutral-200 rounded p-3 text-left space-y-2 font-mono">
              <div className="flex items-center space-x-1.5 text-black font-bold text-xs">
                <Volume2 className="w-3.5 h-3.5 text-black" />
                <span>Response</span>
              </div>
              <p className="text-neutral-800 text-xs font-sans leading-relaxed">{responseMsg}</p>

              {actionUrl && (
                <button
                  onClick={() => {
                    setVoiceOpen(false);
                    navigate(actionUrl);
                  }}
                  className="w-full mt-2 bg-black hover:bg-neutral-800 text-white py-2 px-3 rounded text-xs font-bold flex items-center justify-center space-x-1 transition active:scale-98"
                >
                  <span>Proceed Now</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          )}

          {/* Quick Voice Chips */}
          <div className="pt-2 border-t border-neutral-100">
            <span className="text-[11px] text-neutral-400 font-mono block mb-2">{t.common.voiceHelpTip}</span>
            <div className="flex flex-wrap gap-1.5 justify-center font-mono">
              <button
                onClick={() => handleProcessVoice(lang === 'te' ? 'నాకు 200 కేజీల టమాటాలు అమ్మాలి' : 'I want to sell 200 kg tomatoes')}
                className="text-[11px] bg-neutral-100 hover:bg-neutral-200 text-black px-2.5 py-1 rounded transition border border-neutral-300"
              >
                {lang === 'te' ? 'టమాటాలు అమ్మాలి' : 'Sell Tomatoes'}
              </button>
              <button
                onClick={() => handleProcessVoice(lang === 'te' ? 'ఈరోజు టమాటాల ధర ఎంత?' : 'What is tomato price today?')}
                className="text-[11px] bg-neutral-100 hover:bg-neutral-200 text-black px-2.5 py-1 rounded transition border border-neutral-300"
              >
                {lang === 'te' ? 'ఈరోజు ధర ఎంత?' : 'Market Prices'}
              </button>
              <button
                onClick={() => handleProcessVoice(lang === 'te' ? 'నా ఆర్డర్లు చూపించు' : 'Show my orders')}
                className="text-[11px] bg-neutral-100 hover:bg-neutral-200 text-black px-2.5 py-1 rounded transition border border-neutral-300"
              >
                {lang === 'te' ? 'నా ఆర్డర్లు' : 'My Orders'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
