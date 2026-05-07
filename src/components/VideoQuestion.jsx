import React, { useState, useRef, useEffect } from 'react';
import { Camera, StopCircle, Video, AlertCircle } from 'lucide-react';

const VideoQuestion = ({ onComplete }) => {
    // states: init, recording, submitting
    const [status, setStatus] = useState('init');
    const [timeLeft, setTimeLeft] = useState(60);
    const [errorMsg, setErrorMsg] = useState('');
    const [transcript, setTranscript] = useState('');
    const videoRef = useRef(null);
    const mediaRecorderRef = useRef(null);
    const speechRecRef = useRef(null);
    const chunksRef = useRef([]);
    const timerRef = useRef(null);
    const statusRef = useRef('init');
    const finalTransRef = useRef('');

    // Keep statusRef in sync for the onend closure
    useEffect(() => {
        statusRef.current = status;
    }, [status]);

    useEffect(() => {
        // init camera
        const setupCamera = async () => {
            try {
                const stream = await navigator.mediaDevices.getUserMedia({ 
                    video: true, 
                    audio: { noiseSuppression: true, echoCancellation: true } 
                });
                if (videoRef.current) {
                    videoRef.current.srcObject = stream;
                }
            } catch (err) {
                console.error("Camera access denied", err);
                setErrorMsg("Camera or microphone access denied. Please allow permissions to proceed.");
            }
        };
        setupCamera();

        // init speech recognition
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (SpeechRecognition) {
            const recognition = new SpeechRecognition();
            recognition.continuous = true;
            recognition.interimResults = true;
            recognition.lang = 'en-IN'; // Better accuracy for Indian accents
            
            recognition.onresult = (event) => {
                let interimTrans = '';
                for (let i = event.resultIndex; i < event.results.length; ++i) {
                    if (event.results[i].isFinal) {
                        finalTransRef.current += event.results[i][0].transcript + ' ';
                    } else {
                        interimTrans += event.results[i][0].transcript;
                    }
                }
                setTranscript((finalTransRef.current + interimTrans).trim());
            };
            
            recognition.onend = () => {
                if (statusRef.current === 'recording') {
                    try { recognition.start(); } catch (e) {}
                }
            };
            
            speechRecRef.current = recognition;
        }

        return () => {
            if (videoRef.current && videoRef.current.srcObject) {
                const tracks = videoRef.current.srcObject.getTracks();
                tracks.forEach(track => track.stop());
            }
            if (timerRef.current) clearInterval(timerRef.current);
            if (speechRecRef.current) speechRecRef.current.stop();
        };
    }, []);

    const startRecording = () => {
        chunksRef.current = [];
        const stream = videoRef.current.srcObject;
        
        if (!stream) {
            setErrorMsg("Camera stream not available. Please check permissions.");
            return;
        }

        const mediaRecorder = new MediaRecorder(stream, { mimeType: 'video/webm' });
        
        mediaRecorder.ondataavailable = (e) => {
            if (e.data.size > 0) chunksRef.current.push(e.data);
        };
        
        mediaRecorder.onstop = () => {
            setStatus('submitting');
            if (speechRecRef.current) speechRecRef.current.stop();
            const blob = new Blob(chunksRef.current, { type: 'video/webm' });
            
            // Pass both blob and the final transcript to the parent component
            const finalResult = transcript || finalTransRef.current || "No speech detected.";
            onComplete(blob, finalResult);
        };

        mediaRecorderRef.current = mediaRecorder;
        mediaRecorder.start();
        finalTransRef.current = '';
        if (speechRecRef.current) {
            try { speechRecRef.current.start(); } catch (e) {}
        }
        
        setStatus('recording');
        setTimeLeft(60);
        
        // Strict 60s Recording Timer
        timerRef.current = setInterval(() => {
            setTimeLeft(prev => {
                if (prev <= 1) {
                    clearInterval(timerRef.current);
                    if (mediaRecorder.state === 'recording') {
                        mediaRecorder.stop();
                    }
                    return 0;
                }
                return prev - 1;
            });
        }, 1000);
    };

    const stopRecording = () => {
        if (mediaRecorderRef.current && status === 'recording') {
            clearInterval(timerRef.current);
            mediaRecorderRef.current.stop();
        }
    };

    return (
        <div style={{ padding: '30px', background: '#fff', borderRadius: '16px', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)', textAlign: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px', marginBottom: '16px' }}>
                <Video size={28} color="#2563eb" />
                <h3 style={{ color: '#1e293b', margin: 0, fontSize: '24px' }}>Communication Challenge</h3>
            </div>
            
            <p style={{ color: '#64748b', marginBottom: '24px', fontSize: '16px', maxWidth: '600px', margin: '0 auto 24px' }}>
                <strong>Scenario:</strong> Imagine you are speaking directly to the hiring manager. You have up to 60 seconds to explain why your background makes you a great fit for this role.
            </p>
            
            {errorMsg ? (
                <div style={{ background: '#fef2f2', border: '1px solid #fecaca', padding: '16px', borderRadius: '8px', color: '#991b1b', display: 'flex', alignItems: 'center', gap: '8px', justifyContent: 'center', marginBottom: '20px' }}>
                    <AlertCircle size={20} />
                    {errorMsg}
                </div>
            ) : (
                <div style={{ position: 'relative', width: '100%', maxWidth: '640px', margin: '0 auto', backgroundColor: '#000', borderRadius: '12px', overflow: 'hidden', boxShadow: '0 4px 6px rgba(0,0,0,0.3)' }}>
                    <video ref={videoRef} autoPlay muted playsInline style={{ width: '100%', display: 'block', transform: 'scaleX(-1)' }}></video>
                    
                    {status === 'recording' && (
                        <>
                            <div style={{ position: 'absolute', top: '16px', right: '16px', background: 'rgba(220, 38, 38, 0.9)', color: '#fff', padding: '6px 12px', borderRadius: '8px', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '14px', animation: 'pulse 1.5s infinite' }}>
                                <div style={{ width: '8px', height: '8px', background: '#fff', borderRadius: '50%' }}></div>
                                REC {timeLeft}s
                            </div>
                            {transcript && (
                                <div style={{ position: 'absolute', bottom: '16px', left: '16px', right: '16px', background: 'rgba(0, 0, 0, 0.6)', color: '#fff', padding: '10px', borderRadius: '8px', fontSize: '14px', textAlign: 'left', fontStyle: 'italic' }}>
                                    "{transcript}"
                                </div>
                            )}
                        </>
                    )}

                    {status === 'submitting' && (
                        <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.7)', color: '#fff', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                            <div className="spinner" style={{ width: '40px', height: '40px', border: '4px solid rgba(255,255,255,0.3)', borderTop: '4px solid #fff', borderRadius: '50%', animation: 'spin 1s linear infinite', marginBottom: '16px' }}></div>
                            <span style={{ fontSize: '18px', fontWeight: 'bold' }}>Processing Video...</span>
                        </div>
                    )}
                </div>
            )}

            <div style={{ marginTop: '30px', display: 'flex', justifyContent: 'center', gap: '16px' }}>
                {status === 'init' && !errorMsg && (
                    <button onClick={startRecording} style={{ background: '#2563eb', color: '#fff', padding: '12px 24px', border: 'none', borderRadius: '8px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 'bold', fontSize: '16px', transition: 'background 0.2s' }}>
                        <Camera size={20} /> Start Recording
                    </button>
                )}
                {status === 'recording' && (
                    <button onClick={stopRecording} style={{ background: '#dc2626', color: '#fff', padding: '12px 24px', border: 'none', borderRadius: '8px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 'bold', fontSize: '16px' }}>
                        <StopCircle size={20} /> Stop Recording
                    </button>
                )}
            </div>

            <style>{`
                @keyframes pulse {
                    0% { opacity: 1; }
                    50% { opacity: 0.6; }
                    100% { opacity: 1; }
                }
                @keyframes spin {
                    0% { transform: rotate(0deg); }
                    100% { transform: rotate(360deg); }
                }
            `}</style>
        </div>
    );
};

export default VideoQuestion;
