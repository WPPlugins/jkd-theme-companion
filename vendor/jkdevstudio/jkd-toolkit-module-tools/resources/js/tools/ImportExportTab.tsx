import ExportCard from '../backup/ExportCard';
import ImportCard from '../backup/ImportCard';

export default function ImportExportTab() {
  return (
    <div className="grid grid-cols-1 @4xl/page:grid-cols-2 gap-6">
      <ExportCard />
      <ImportCard />
    </div>
  );
}
