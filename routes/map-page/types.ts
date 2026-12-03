export type MapPageSearchParams = Partial<Record<'id' | 'replay' | 'userId' | 'recordCategory', string>>;

export interface MapPageProps {
  onVideoExportStateChange?: (isExporting: boolean) => void;
}
