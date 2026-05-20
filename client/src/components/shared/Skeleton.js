import React from 'react';
import '../../styles/Skeleton.css';

function Skeleton({ width, height, borderRadius }) {
  return <div className="skeleton" style={{ width, height, borderRadius }} />;
}

export default Skeleton;
