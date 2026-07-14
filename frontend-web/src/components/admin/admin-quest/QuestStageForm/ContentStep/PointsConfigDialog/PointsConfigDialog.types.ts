export type PointsConfigDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  initialPoints: number;
  max?: number;
  onSave: (points: number) => void;
};
