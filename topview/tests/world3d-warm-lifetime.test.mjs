import assert from 'node:assert/strict';
import test from 'node:test';
import {worldWarmLease} from '../src/world3d-view.mjs';

const deferred=()=>{
  let resolve,reject;
  const promise=new Promise((yes,no)=>{resolve=yes;reject=no;});
  return {promise,resolve,reject};
};

test('retiring a rest keeps all of its shader materials until both variants settle',async()=>{
  const lease=worldWarmLease(),first=deferred(),second=deferred(),disposed=[];
  assert.equal(lease.track(first.promise),first.promise);
  lease.track(second.promise);
  lease.retire(()=>disposed.push('fire/log'));
  lease.retire(()=>disposed.push('old actors/sky'));
  first.resolve();await first.promise;
  assert.deepEqual(disposed,[]);
  second.resolve();await second.promise;
  assert.deepEqual(disposed,['fire/log','old actors/sky']);
});

test('one failed variant cannot release materials still read by the other native compile',async()=>{
  const lease=worldWarmLease(),first=deferred(),second=deferred();let disposed=false;
  lease.track(first.promise);lease.track(second.promise);
  lease.retire(()=>{disposed=true;});
  first.reject(new Error('second shader setup failed'));
  await assert.rejects(first.promise,/shader setup/);
  assert.equal(disposed,false);
  second.resolve();await second.promise;
  assert.equal(disposed,true);
});

test('a later shader warm remains a reader after the old view has already retired',async()=>{
  const lease=worldWarmLease(),old=deferred(),next=deferred();let gpuReleases=0;
  lease.track(old.promise);
  lease.retire(()=>gpuReleases++);
  lease.track(next.promise);
  old.resolve();await old.promise;
  assert.equal(gpuReleases,0);
  next.resolve();await next.promise;
  assert.equal(gpuReleases,1);
});

test('an idle renderer releases retired resources synchronously',()=>{
  const lease=worldWarmLease();let disposed=0;
  lease.retire(()=>disposed++);
  assert.equal(disposed,1);
});
