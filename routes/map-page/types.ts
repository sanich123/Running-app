export type MapPageSearchParams = Partial<Record<'id' | 'replay' | 'userId' | 'recordCategory' | 'raw', string>>;

export interface MapPageProps {
  onVideoExportStateChange?: (isExporting: boolean) => void;
}
