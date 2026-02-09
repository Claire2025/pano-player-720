export interface PanoramaData {
  id: string;
  url: string;
  name: string;
  timestamp: number;
}

export interface AnalysisState {
  isAnalyzing: boolean;
  result: string | null;
  error: string | null;
}