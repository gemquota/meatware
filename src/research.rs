//! Additional deterministic research primitives for milestones 006–009.
use std::collections::{BTreeMap, BTreeSet};
use crate::{Engine, Mutation, ScalarField, Error as WorldError};

#[derive(Clone, Debug, PartialEq)]
pub struct ReplayBatch { pub revision: u64, pub mutations: Vec<Mutation> }
#[derive(Clone, Debug, Default, PartialEq)]
pub struct ReplayLog { batches: Vec<ReplayBatch> }
#[derive(Clone, Debug, PartialEq, Eq)]
pub enum ReplayError { NonSequentialRevision, EmptyBatch, CommitFailed }
impl ReplayLog {
    pub fn batches(&self) -> &[ReplayBatch] { &self.batches }
    pub fn append(&mut self, revision: u64, mutations: Vec<Mutation>) -> Result<(), ReplayError> {
        if mutations.is_empty() { return Err(ReplayError::EmptyBatch); }
        let expected = self.batches.last().map_or(1, |b| b.revision.saturating_add(1));
        if revision != expected { return Err(ReplayError::NonSequentialRevision); }
        self.batches.push(ReplayBatch { revision, mutations }); Ok(())
    }
    pub fn replay(&self) -> Result<Engine, ReplayError> {
        let mut engine = Engine::default();
        for batch in &self.batches {
            for mutation in &batch.mutations { engine.propose(mutation.clone()); }
            engine.commit_pending().map_err(|_| ReplayError::CommitFailed)?;
        }
        Ok(engine)
    }
}

#[derive(Clone, Debug, Default)]
pub struct SpatialIndex { cell_size: f64, cells: BTreeMap<(i32,i32), BTreeSet<u64>>, positions: BTreeMap<u64,(f64,f64)> }
#[derive(Clone, Debug, PartialEq, Eq)]
pub enum SpatialError { InvalidCellSize, InvalidPosition, DuplicateId, MissingId, InvalidRadius }
impl SpatialIndex {
    pub fn new(cell_size: f64) -> Result<Self, SpatialError> {
        if !cell_size.is_finite() || cell_size <= 0.0 { return Err(SpatialError::InvalidCellSize); }
        Ok(Self { cell_size, cells:BTreeMap::new(), positions:BTreeMap::new() })
    }
    fn cell(&self, x:f64, y:f64)->(i32,i32) { ((x/self.cell_size).floor() as i32,(y/self.cell_size).floor() as i32) }
    pub fn insert(&mut self,id:u64,x:f64,y:f64)->Result<(),SpatialError>{
        if !x.is_finite()||!y.is_finite(){return Err(SpatialError::InvalidPosition)}
        if self.positions.contains_key(&id){return Err(SpatialError::DuplicateId)}
        self.cells.entry(self.cell(x,y)).or_default().insert(id); self.positions.insert(id,(x,y)); Ok(())
    }
    pub fn remove(&mut self,id:u64)->Result<(),SpatialError>{
        let (x,y)=self.positions.remove(&id).ok_or(SpatialError::MissingId)?;
        let key=self.cell(x,y); if let Some(ids)=self.cells.get_mut(&key){ids.remove(&id);if ids.is_empty(){self.cells.remove(&key);}} Ok(())
    }
    pub fn query_radius(&self,x:f64,y:f64,radius:f64)->Result<Vec<u64>,SpatialError>{
        if !x.is_finite()||!y.is_finite(){return Err(SpatialError::InvalidPosition)}
        if !radius.is_finite()||radius<0.0{return Err(SpatialError::InvalidRadius)}
        let min=self.cell(x-radius,y-radius);let max=self.cell(x+radius,y+radius);let r2=radius*radius;
        let mut found=Vec::new();
        for cy in min.1..=max.1 { for cx in min.0..=max.0 {
            if let Some(ids)=self.cells.get(&(cx,cy)){for id in ids{
                let (px,py)=self.positions[id];if (px-x).powi(2)+(py-y).powi(2)<=r2{found.push(*id);}
            }}
        }}
        found.sort_unstable();Ok(found)
    }
    pub fn len(&self)->usize{self.positions.len()}
    pub fn is_empty(&self)->bool{self.positions.is_empty()}
}

#[derive(Clone, Debug, Default, PartialEq)]
pub struct ResourceLedger { balances:BTreeMap<String,f64>, transferred:f64 }
#[derive(Clone, Debug, PartialEq, Eq)]
pub enum LedgerError { InvalidAmount, InsufficientFunds, EmptyResource }
impl ResourceLedger {
    pub fn balance(&self,name:&str)->f64{*self.balances.get(name).unwrap_or(&0.0)}
    pub fn total(&self)->f64{self.balances.values().sum()}
    pub fn deposit(&mut self,name:impl Into<String>,amount:f64)->Result<(),LedgerError>{
        let name=name.into();if name.trim().is_empty(){return Err(LedgerError::EmptyResource)}
        if !amount.is_finite()||amount<0.0{return Err(LedgerError::InvalidAmount)}
        let next=self.balance(&name)+amount;if !next.is_finite(){return Err(LedgerError::InvalidAmount)}
        self.balances.insert(name,next);Ok(())
    }
    pub fn transfer(&mut self,from:&str,to:&str,amount:f64)->Result<(),LedgerError>{
        if from.trim().is_empty()||to.trim().is_empty(){return Err(LedgerError::EmptyResource)}
        if !amount.is_finite()||amount<0.0{return Err(LedgerError::InvalidAmount)}
        let available=self.balance(from);if available<amount{return Err(LedgerError::InsufficientFunds)}
        if from==to{return Ok(())}
        let destination=self.balance(to)+amount;if !destination.is_finite(){return Err(LedgerError::InvalidAmount)}
        self.balances.insert(from.into(),available-amount);self.balances.insert(to.into(),destination);
        self.transferred+=amount;Ok(())
    }
    pub fn transferred(&self)->f64{self.transferred}
}

#[derive(Clone, Debug, PartialEq)]
pub struct Genome { pub genes:Vec<f64> }
#[derive(Clone, Debug, PartialEq, Eq)]
pub enum GenomeError { Empty, InvalidRate, InvalidAmplitude, InvalidGene }
impl Genome {
    pub fn mutate(&self,seed:u64,rate:f64,amplitude:f64)->Result<Self,GenomeError>{
        if self.genes.is_empty(){return Err(GenomeError::Empty)}
        if !rate.is_finite()||!(0.0..=1.0).contains(&rate){return Err(GenomeError::InvalidRate)}
        if !amplitude.is_finite()||amplitude<0.0{return Err(GenomeError::InvalidAmplitude)}
        if self.genes.iter().any(|g|!g.is_finite()||!(-1.0..=1.0).contains(g)){return Err(GenomeError::InvalidGene)}
        let mut state=seed;let mut genes=self.genes.clone();
        for gene in &mut genes {
            state=state.wrapping_mul(6364136223846793005).wrapping_add(1442695040888963407);
            let unit=((state>>11) as f64)/((1u64<<53) as f64);
            if unit<rate {
                state=state.wrapping_mul(6364136223846793005).wrapping_add(1442695040888963407);
                let delta=(((state>>11) as f64)/((1u64<<53) as f64)*2.0-1.0)*amplitude;
                *gene=(*gene+delta).clamp(-1.0,1.0);
            }
        }
        Ok(Self{genes})
    }
}

#[cfg(test)]
mod tests {
 use super::*;
 #[test] fn replay_log_reconstructs_committed_state(){let mut log=ReplayLog::default();log.append(1,vec![Mutation::CreateEntity]).unwrap();log.append(2,vec![Mutation::SetEntityProperty{id:1,key:"energy".into(),value:crate::Value::Number(3.0)}]).unwrap();let e=log.replay().unwrap();assert_eq!(e.world().entity_properties(1).unwrap().get("energy"),Some(&crate::Value::Number(3.0)));}
 #[test] fn replay_rejects_gaps_and_empty_batches(){let mut l=ReplayLog::default();assert_eq!(l.append(2,vec![Mutation::CreateEntity]),Err(ReplayError::NonSequentialRevision));assert_eq!(l.append(1,vec![]),Err(ReplayError::EmptyBatch));}
 #[test] fn spatial_index_filters_by_exact_radius_and_updates(){let mut s=SpatialIndex::new(10.0).unwrap();s.insert(2,1.0,1.0).unwrap();s.insert(1,4.0,0.0).unwrap();s.insert(3,20.0,0.0).unwrap();assert_eq!(s.query_radius(0.0,0.0,4.0).unwrap(),vec![1,2]);s.remove(2).unwrap();assert_eq!(s.len(),2);assert_eq!(s.query_radius(0.0,0.0,4.0).unwrap(),vec![1]);}
 #[test] fn ledger_transfers_conserve_and_reject_overdraw(){let mut l=ResourceLedger::default();l.deposit("nutrient",10.0).unwrap();let before=l.total();l.transfer("nutrient","cell",3.5).unwrap();assert_eq!(l.total(),before);assert_eq!(l.balance("cell"),3.5);assert_eq!(l.transfer("cell","waste",4.0),Err(LedgerError::InsufficientFunds));}
 #[test] fn genome_mutation_is_seed_reproducible_and_bounded(){let g=Genome{genes:vec![0.2,-0.4,0.9]};let a=g.mutate(42,1.0,0.5).unwrap();assert_eq!(a,g.mutate(42,1.0,0.5).unwrap());assert!(a.genes.iter().all(|v|(-1.0..=1.0).contains(v)));}
}
