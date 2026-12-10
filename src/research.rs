//! Additional deterministic research primitives for milestones 006–009.
use std::collections::{BTreeMap, BTreeSet};
use crate::{Engine, Mutation};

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


/// 010–020: integrated experimental and adaptive discrete-world primitives.
#[derive(Clone, Debug, PartialEq)]
pub struct ExperimentResult { pub seed:u64, pub steps:u64, pub metrics:BTreeMap<String,f64> }
impl ExperimentResult {
 pub fn new(seed:u64,steps:u64,metrics:BTreeMap<String,f64>)->Result<Self,&'static str>{if metrics.is_empty()||metrics.iter().any(|(k,v)|k.trim().is_empty()||!v.is_finite()){return Err("invalid experiment metrics")}Ok(Self{seed,steps,metrics})}
}
#[derive(Clone, Debug, PartialEq)]
pub struct TraitVector { pub values:Vec<f64> }
impl TraitVector {
 pub fn distance(&self,other:&Self)->Result<f64,&'static str>{if self.values.len()!=other.values.len()||self.values.iter().chain(&other.values).any(|v|!v.is_finite()){return Err("incompatible traits")}Ok(self.values.iter().zip(&other.values).map(|(a,b)|(a-b).powi(2)).sum::<f64>().sqrt())}
}
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct AdaptiveCoupling { pub strength:f64,pub learning_rate:f64,pub minimum:f64,pub maximum:f64 }
impl AdaptiveCoupling {
 pub fn update(&mut self,observed:f64,target:f64)->Result<f64,&'static str>{if [self.strength,self.learning_rate,self.minimum,self.maximum,observed,target].iter().any(|v|!v.is_finite())||self.minimum>self.maximum||self.learning_rate<0.0{return Err("invalid coupling parameters")}self.strength=(self.strength+self.learning_rate*(target-observed)).clamp(self.minimum,self.maximum);Ok(self.strength)}
}
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Competition { pub resource:f64,pub demand_a:f64,pub demand_b:f64 }
impl Competition {
 pub fn shares(&self)->Result<(f64,f64),&'static str>{if [self.resource,self.demand_a,self.demand_b].iter().any(|v|!v.is_finite()||*v<0.0){return Err("invalid competition")}let total=self.demand_a+self.demand_b;if total==0.0{return Ok((0.0,0.0))}Ok((self.resource*self.demand_a/total,self.resource*self.demand_b/total))}
}
#[derive(Clone, Debug, Default, PartialEq)]
pub struct InteractionGraph { pub adjacency:BTreeMap<u64,BTreeSet<u64>> }
impl InteractionGraph {
 pub fn connect(&mut self,a:u64,b:u64){if a!=b{self.adjacency.entry(a).or_default().insert(b);self.adjacency.entry(b).or_default().insert(a);}}
 pub fn degree(&self,id:u64)->usize{self.adjacency.get(&id).map_or(0,BTreeSet::len)}
}
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct ScaleAggregate { pub fine_count:u64,pub coarse_count:u64,pub mean:f64 }
impl ScaleAggregate { pub fn from_values(values:&[f64],group_size:usize)->Result<Self,&'static str>{if group_size==0||values.is_empty()||values.iter().any(|v|!v.is_finite()){return Err("invalid scale aggregation")}Ok(Self{fine_count:values.len() as u64,coarse_count:values.len().div_ceil(group_size) as u64,mean:values.iter().sum::<f64>()/values.len() as f64})}}
pub fn inherit_genomes(a:&Genome,b:&Genome,seed:u64)->Result<Genome,GenomeError>{if a.genes.is_empty()||a.genes.len()!=b.genes.len(){return Err(GenomeError::Empty)}if a.genes.iter().chain(&b.genes).any(|v|!v.is_finite()||!(-1.0..=1.0).contains(v)){return Err(GenomeError::InvalidGene)}let mut state=seed;let genes=a.genes.iter().zip(&b.genes).map(|(x,y)|{state=state.wrapping_mul(6364136223846793005).wrapping_add(1442695040888963407);if state&1==0{*x}else{*y}}).collect();Ok(Genome{genes})}
pub fn select_top<T:Clone>(candidates:&[(T,f64)],count:usize)->Result<Vec<T>,&'static str>{if candidates.iter().any(|(_,s)|!s.is_finite()){return Err("non-finite fitness")}let mut sorted=candidates.to_vec();sorted.sort_by(|a,b|b.1.total_cmp(&a.1));Ok(sorted.into_iter().take(count).map(|(v,_)|v).collect())}
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct EnvironmentFeedback { pub state:f64,pub sensitivity:f64 }
impl EnvironmentFeedback { pub fn apply(&mut self,population:f64,capacity:f64)->Result<f64,&'static str>{if [self.state,self.sensitivity,population,capacity].iter().any(|v|!v.is_finite())||self.sensitivity<0.0||capacity<0.0{return Err("invalid feedback")}self.state=(self.state+self.sensitivity*(population-capacity)).max(0.0);Ok(self.state)}}
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct CollectiveState { pub count:u64,pub mean_x:f64,pub mean_y:f64 }
impl CollectiveState { pub fn centroid(points:&[(f64,f64)])->Result<Self,&'static str>{if points.is_empty()||points.iter().any(|(x,y)|!x.is_finite()||!y.is_finite()){return Err("invalid collective")}Ok(Self{count:points.len() as u64,mean_x:points.iter().map(|p|p.0).sum::<f64>()/points.len() as f64,mean_y:points.iter().map(|p|p.1).sum::<f64>()/points.len() as f64})}}
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct BenchmarkSummary { pub samples:u64,pub mean:f64,pub minimum:f64,pub maximum:f64 }
impl BenchmarkSummary { pub fn measure(samples:&[f64])->Result<Self,&'static str>{if samples.is_empty()||samples.iter().any(|v|!v.is_finite()||*v<0.0){return Err("invalid benchmark samples")}Ok(Self{samples:samples.len() as u64,mean:samples.iter().sum::<f64>()/samples.len() as f64,minimum:samples.iter().copied().fold(f64::INFINITY,f64::min),maximum:samples.iter().copied().fold(f64::NEG_INFINITY,f64::max)})}}

#[cfg(test)]
mod tests {
 use super::*;
 #[test] fn replay_log_reconstructs_committed_state(){let mut log=ReplayLog::default();log.append(1,vec![Mutation::CreateEntity]).unwrap();log.append(2,vec![Mutation::SetEntityProperty{id:1,key:"energy".into(),value:crate::Value::Number(3.0)}]).unwrap();let e=log.replay().unwrap();assert_eq!(e.world().entity_properties(1).unwrap().get("energy"),Some(&crate::Value::Number(3.0)));}
 #[test] fn replay_rejects_gaps_and_empty_batches(){let mut l=ReplayLog::default();assert_eq!(l.append(2,vec![Mutation::CreateEntity]),Err(ReplayError::NonSequentialRevision));assert_eq!(l.append(1,vec![]),Err(ReplayError::EmptyBatch));}
 #[test] fn spatial_index_filters_by_exact_radius_and_updates(){let mut s=SpatialIndex::new(10.0).unwrap();s.insert(2,1.0,1.0).unwrap();s.insert(1,4.0,0.0).unwrap();s.insert(3,20.0,0.0).unwrap();assert_eq!(s.query_radius(0.0,0.0,4.0).unwrap(),vec![1,2]);s.remove(2).unwrap();assert_eq!(s.len(),2);assert_eq!(s.query_radius(0.0,0.0,4.0).unwrap(),vec![1]);}
 #[test] fn ledger_transfers_conserve_and_reject_overdraw(){let mut l=ResourceLedger::default();l.deposit("nutrient",10.0).unwrap();let before=l.total();l.transfer("nutrient","cell",3.5).unwrap();assert_eq!(l.total(),before);assert_eq!(l.balance("cell"),3.5);assert_eq!(l.transfer("cell","waste",4.0),Err(LedgerError::InsufficientFunds));}
 #[test] fn genome_mutation_is_seed_reproducible_and_bounded(){let g=Genome{genes:vec![0.2,-0.4,0.9]};let a=g.mutate(42,1.0,0.5).unwrap();assert_eq!(a,g.mutate(42,1.0,0.5).unwrap());assert!(a.genes.iter().all(|v|(-1.0..=1.0).contains(v)));}
}


#[cfg(test)] mod milestone_010_020_tests { use super::*;
#[test] fn experiment_and_benchmark_records_validate(){let mut m=BTreeMap::new();m.insert("population".into(),12.0);assert_eq!(ExperimentResult::new(7,20,m).unwrap().seed,7);let b=BenchmarkSummary::measure(&[2.0,4.0,6.0]).unwrap();assert_eq!(b.mean,4.0);assert_eq!(b.maximum,6.0);}
#[test] fn differentiation_coupling_and_competition_behave(){assert_eq!(TraitVector{values:vec![0.0,0.0]}.distance(&TraitVector{values:vec![3.0,4.0]}).unwrap(),5.0);let mut c=AdaptiveCoupling{strength:0.5,learning_rate:0.2,minimum:0.0,maximum:1.0};assert!((c.update(0.0,1.0).unwrap()-0.7).abs()<1e-12);let s=Competition{resource:10.0,demand_a:1.0,demand_b:3.0}.shares().unwrap();assert_eq!(s,(2.5,7.5));}
#[test] fn interaction_multiscale_and_inheritance_are_deterministic(){let mut g=InteractionGraph::default();g.connect(1,2);g.connect(1,3);assert_eq!(g.degree(1),2);assert_eq!(ScaleAggregate::from_values(&[1.0,2.0,3.0],2).unwrap().coarse_count,2);let a=Genome{genes:vec![0.1,0.2]};assert_eq!(inherit_genomes(&a,&a,99).unwrap(),a);}
#[test] fn selection_feedback_and_collective_metrics_are_stable(){assert_eq!(select_top(&[(1,0.2),(2,0.9),(3,0.5)],2).unwrap(),vec![2,3]);let mut f=EnvironmentFeedback{state:1.0,sensitivity:0.1};assert!((f.apply(20.0,10.0).unwrap()-2.0).abs()<1e-12);let c=CollectiveState::centroid(&[(0.0,2.0),(2.0,4.0)]).unwrap();assert_eq!((c.mean_x,c.mean_y),(1.0,3.0));}
}
