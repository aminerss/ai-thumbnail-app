"use client";

import { useRef, useState } from "react";
import {
  ReactSketchCanvas,
  ReactSketchCanvasRef,
} from "react-sketch-canvas";

export default function Home() {
  const canvasRef = useRef<ReactSketchCanvasRef>(null);

  const [prompt, setPrompt] = useState("");
  const [editPrompt, setEditPrompt] = useState("");
  const [image, setImage] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [strokeColor, setStrokeColor] = useState("#000000");
  const [strokeWidth, setStrokeWidth] = useState(5);
  const [isEraser, setIsEraser] = useState(false);

  const [referenceImages, setReferenceImages] = useState<string[]>([]);
  const [selectionActive, setSelectionActive] = useState(false);

  const setDrawMode = async () => {
    setIsEraser(false);
    await canvasRef.current?.eraseMode(false);
  };

  const setEraseMode = async () => {
    setIsEraser(true);
    await canvasRef.current?.eraseMode(true);
  };

  const undo = async () => {
    await canvasRef.current?.undo();
  };

  const redo = async () => {
    await canvasRef.current?.redo();
  };

  const clearCanvas = async () => {
    await canvasRef.current?.clearCanvas();
  };

  const handleReferenceUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const files = e.target.files;
    if (!files) return;

    const fileArray = Array.from(files).slice(0, 4);

    const promises = fileArray.map(
      (file) =>
        new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onloadend = () => resolve(reader.result as string);
          reader.onerror = reject;
          reader.readAsDataURL(file);
        })
    );

    try {
      const dataUrls = await Promise.all(promises);
      setReferenceImages(dataUrls);
    } catch {
      setError("Erreur pendant le chargement des images.");
    }
  };

  const clearReferences = () => {
    setReferenceImages([]);
  };

  const generateFromSketch = async () => {
    setLoading(true);
    setError("");
    setImage("");

    try {
      const sketchDataUrl = await canvasRef.current?.exportImage("png");

      if (!sketchDataUrl) {
        setError("Impossible d’exporter le croquis.");
        setLoading(false);
        return;
      }

      const res = await fetch("/api/generate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          prompt,
          sketchDataUrl,
          referenceImages,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Erreur pendant la génération.");
        setLoading(false);
        return;
      }

      if (data.image) {
        setImage(`data:image/png;base64,${data.image}`);
      } else {
        setError("Aucune image reçue.");
      }
    } catch {
      setError("Erreur réseau ou serveur.");
    }

    setLoading(false);
  };

  const downloadImage = () => {
    if (!image) return;

    const link = document.createElement("a");
    link.href = image;
    link.download = "thumbnail-generated.png";
    link.click();
  };

  return (
    <main className="min-h-screen bg-[#050505] text-white p-6">
      <div className="max-w-[1600px] mx-auto">
        <header className="mb-6 text-center">
          <h1 className="text-5xl font-bold tracking-tight">
            AI Thumbnail Studio
          </h1>
          <p className="text-gray-400 mt-3">
            Dessine ton idée, ajoute des références, écris ton script, puis génère une miniature.
          </p>
        </header>

        <section className="grid grid-cols-[1fr_90px_420px] gap-6 items-start">
          <div className="bg-white rounded-[36px] overflow-hidden border border-white/20 shadow-2xl min-h-[560px]">
            <ReactSketchCanvas
              ref={canvasRef}
              width="100%"
              height="560px"
              strokeWidth={strokeWidth}
              strokeColor={strokeColor}
              canvasColor="white"
            />
          </div>

          <aside className="bg-red-600 rounded-3xl p-4 flex flex-col gap-4 items-center shadow-xl">
            <button
              onClick={setDrawMode}
              className={`w-full py-3 rounded-xl font-bold ${
                !isEraser ? "bg-white text-black" : "bg-red-800"
              }`}
            >
              ✏️
            </button>

            <button
              onClick={setEraseMode}
              className={`w-full py-3 rounded-xl font-bold ${
                isEraser ? "bg-white text-black" : "bg-red-800"
              }`}
            >
              🧽
            </button>

            <button
              onClick={undo}
              className="w-full py-3 rounded-xl bg-red-800 font-bold"
            >
              ↶
            </button>

            <button
              onClick={redo}
              className="w-full py-3 rounded-xl bg-red-800 font-bold"
            >
              ↷
            </button>

            <button
              onClick={clearCanvas}
              className="w-full py-3 rounded-xl bg-black font-bold"
            >
              Clear
            </button>

            <div className="w-full h-px bg-white/30 my-2" />

            <input
              type="color"
              value={strokeColor}
              onChange={(e) => setStrokeColor(e.target.value)}
              className="w-full h-12 rounded-xl cursor-pointer"
            />

            <input
              type="range"
              min="1"
              max="30"
              value={strokeWidth}
              onChange={(e) => setStrokeWidth(Number(e.target.value))}
              className="w-full"
            />

            <p className="text-xs text-center">
              Taille : {strokeWidth}
            </p>
          </aside>

          <aside className="space-y-6">
            <div className="bg-[#1a1a1a] border border-white/10 rounded-3xl p-5 shadow-xl">
              <h2 className="text-2xl font-bold mb-3">
                Script / Prompt
              </h2>

              <textarea
                className="w-full h-56 p-4 rounded-2xl bg-[#2a2a2a] text-white border border-white/10 outline-none focus:border-blue-500"
                placeholder="Décris ta miniature : sujet, ambiance, style, couleurs, expressions, texte dans l’image..."
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
              />
            </div>

            <div className="bg-yellow-400 text-black rounded-3xl p-5 shadow-xl">
              <h2 className="text-2xl font-bold mb-3">
                Images d’inspiration
              </h2>

              <input
                type="file"
                accept="image/*"
                multiple
                onChange={handleReferenceUpload}
                className="mb-4 block w-full text-sm"
              />

              <div className="grid grid-cols-2 gap-3">
                {referenceImages.length === 0 && (
                  <div className="col-span-2 border-2 border-dashed border-black/40 rounded-2xl h-32 flex items-center justify-center text-black/60 font-semibold">
                    Ajoute jusqu’à 4 images
                  </div>
                )}

                {referenceImages.map((src, index) => (
                  <img
                    key={index}
                    src={src}
                    alt={`Reference ${index + 1}`}
                    className="w-full h-32 object-cover rounded-2xl border border-black/20"
                  />
                ))}
              </div>

              {referenceImages.length > 0 && (
                <button
                  onClick={clearReferences}
                  className="mt-4 bg-black text-white px-4 py-3 rounded-xl font-bold"
                >
                  Clear references
                </button>
              )}
            </div>

            <button
              onClick={generateFromSketch}
              className="w-full bg-blue-700 hover:bg-blue-600 transition text-white text-4xl py-6 rounded-3xl font-bold shadow-xl"
            >
              {loading ? "Generating..." : "Generate"}
            </button>

            {error && (
              <p className="text-red-400 font-semibold bg-red-950/40 border border-red-500/30 p-4 rounded-2xl">
                {error}
              </p>
            )}
          </aside>
        </section>

        <section className="grid grid-cols-[1fr_420px] gap-6 mt-8">
          <div className="bg-[#111] border border-white/10 rounded-3xl p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-3xl font-bold">
                Image générée
              </h2>

              <button
                onClick={downloadImage}
                disabled={!image}
                className={`px-5 py-3 rounded-xl font-bold ${
                  image
                    ? "bg-white text-black"
                    : "bg-gray-700 text-gray-400 cursor-not-allowed"
                }`}
              >
                Download
              </button>
            </div>

            <div className="relative min-h-[420px] border-2 border-dashed border-gray-600 rounded-3xl flex items-center justify-center overflow-hidden bg-black">
              {!image && (
                <p className="text-gray-500 text-xl">
                  L’image générée apparaîtra ici
                </p>
              )}

              {image && (
                <img
                  src={image}
                  alt="Generated thumbnail"
                  className="max-w-full max-h-[620px] object-contain"
                />
              )}

              {image && selectionActive && (
                <div className="absolute top-20 left-20 w-64 h-40 border-4 border-blue-500 bg-blue-500/20 rounded-xl">
                  <span className="absolute -top-8 left-0 bg-blue-600 px-3 py-1 rounded-lg text-sm font-bold">
                    Zone sélectionnée
                  </span>
                </div>
              )}
            </div>
          </div>

          <div className="bg-[#1a1a1a] border border-white/10 rounded-3xl p-5">
            <h2 className="text-2xl font-bold mb-3">
              Modifier une zone
            </h2>

            <p className="text-gray-400 mb-4">
              Active une zone de sélection sur l’image générée, puis écris la modification voulue.
            </p>

            <button
              onClick={() => setSelectionActive(!selectionActive)}
              disabled={!image}
              className={`w-full px-5 py-4 rounded-xl font-bold mb-4 ${
                image
                  ? "bg-blue-700 hover:bg-blue-600"
                  : "bg-gray-700 text-gray-400 cursor-not-allowed"
              }`}
            >
              {selectionActive ? "Désactiver la sélection" : "Sélectionner une zone"}
            </button>

            <textarea
              className="w-full h-44 p-4 rounded-2xl bg-[#2a2a2a] text-white border border-white/10 outline-none focus:border-blue-500"
              placeholder="Exemple : remplace cette zone par un visage plus choqué, ajoute une lumière rouge, change le fond..."
              value={editPrompt}
              onChange={(e) => setEditPrompt(e.target.value)}
            />

            <button
              disabled={!image || !selectionActive || !editPrompt}
              className={`w-full mt-4 px-5 py-4 rounded-xl font-bold ${
                image && selectionActive && editPrompt
                  ? "bg-white text-black"
                  : "bg-gray-700 text-gray-400 cursor-not-allowed"
              }`}
            >
              Modifier la zone
            </button>

            <p className="text-gray-500 text-sm mt-4">
              Cette partie est prête visuellement. Ensuite, on ajoutera le vrai système de sélection + masque pour modifier seulement la zone choisie.
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}