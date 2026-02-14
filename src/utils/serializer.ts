// Centralized ObjectId serialization utility
export const serializeObjectIds = (obj: any): any => {
  const jsonStr = JSON.stringify(obj, (key, value) => {
    // Handle ObjectId - convert to string
    if (value && typeof value === 'object' && value._bsontype === 'ObjectId') {
      return value.toString();
    }
    // Handle Date - convert to ISO string
    if (value instanceof Date) {
      return value.toISOString();
    }
    return value;
  });
  
  return JSON.parse(jsonStr);
};

// Serialize single document
export const serializeDoc = (doc: any) => {
  if (!doc) return null;
  return serializeObjectIds(doc.toObject ? doc.toObject() : doc);
};

// Serialize array of documents
export const serializeDocs = (docs: any[]) => {
  return docs.map(doc => serializeDoc(doc));
};
