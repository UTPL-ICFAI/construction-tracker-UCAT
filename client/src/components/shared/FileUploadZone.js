import React, { useCallback, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { FaCloudUploadAlt } from 'react-icons/fa';
import '../../styles/FileUploadZone.css';

function FileUploadZone({ onFilesSelected, accept, multiple = false, label }) {
  const [files, setFiles] = useState([]);
  const acceptLabel = typeof accept === 'string'
    ? accept
    : Object.values(accept || {}).flat().join(', ');

  const onDrop = useCallback(
    (acceptedFiles) => {
      setFiles(acceptedFiles);
      onFilesSelected(acceptedFiles);
    },
    [onFilesSelected]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({ accept, multiple, onDrop });

  return (
    <div className="upload-zone">
      {label && <div className="upload-label">{label}</div>}
      <div className={`upload-box ${isDragActive ? 'active' : ''}`} {...getRootProps()}>
        <input {...getInputProps()} />
        <FaCloudUploadAlt size={32} />
        <p>Drag & drop or click to upload</p>
        {acceptLabel && <span className="upload-accept">{acceptLabel}</span>}
      </div>
      <div className="upload-chips">
        {files.map((file) => (
          <span key={file.name} className="chip">{file.name}</span>
        ))}
      </div>
    </div>
  );
}

export default FileUploadZone;
