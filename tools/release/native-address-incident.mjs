import {readFile} from 'node:fs/promises';

// Closed incident, not a general exception mechanism. Retention/expiry still
// belongs to selectPublishedGenerations; this data never keeps a URL by itself.
export const incident=JSON.parse(await readFile(new URL('./native-address-incident-20261206.json',import.meta.url)));
const exactFile=file=>incident.files.find(f=>f.path===file.path&&f.bytes===file.bytes&&f.sha256===file.sha256);
const exactPublication=p=>incident.publications.some(f=>f.sourceSha===p?.sourceSha&&
  f.evidence===p.evidence&&f.publishedAt===p.publishedAt&&f.publishedAtPrecision===p.publishedAtPrecision);

export function historicalAddress(file,publication){
  if(!exactFile(file)||!exactPublication(publication))throw Error('Unattested native address mismatch '+file.path);
  return {...file,addressing:incident.incident};
}

export function validateHistoricalAddress(file,publication){
  if(file.addressing!==incident.incident||!exactFile(file)||publication&&!exactPublication(publication))
    throw Error('Invalid historical native address '+file.path);
}

export function validateHistoricalPublication(publication){
  for(const file of publication.files??[])if(file.addressing)validateHistoricalAddress(file,publication);
}
