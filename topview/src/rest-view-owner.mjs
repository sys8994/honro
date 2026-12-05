// Equipment transactions replace the profile object without changing journeys.
// Imports and normal/debug switches have their own stable ownership boundaries.
export function captureRestProfile(app){
  const store=app.activeProfileStore(),revision=app.profileImportSequence,debug=app.debugMode;
  return ()=>app.activeProfileStore()===store&&app.profileImportSequence===revision&&app.debugMode===debug;
}
