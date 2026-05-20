import React from 'react';
import Skeleton from './Skeleton';
import '../../styles/DataTable.css';

function DataTable({ columns, data, loading, emptyMessage }) {
  return (
    <div className="data-table">
      <table>
        <thead>
          <tr>
            {columns.map((col) => (
              <th key={col.key}>{col.label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {loading &&
            Array.from({ length: 5 }).map((_, i) => (
              <tr key={`sk-${i}`}>
                <td colSpan={columns.length}>
                  <Skeleton width="100%" height="24px" borderRadius="6px" />
                </td>
              </tr>
            ))}
          {!loading && data.length === 0 && (
            <tr>
              <td colSpan={columns.length} className="empty">
                {emptyMessage || 'No data'}
              </td>
            </tr>
          )}
          {!loading &&
            data.map((row) => (
              <tr key={row.id || JSON.stringify(row)}>
                {columns.map((col) => (
                  <td key={col.key}>
                    {col.render ? col.render(row) : row[col.key]}
                  </td>
                ))}
              </tr>
            ))}
        </tbody>
      </table>
    </div>
  );
}

export default DataTable;
