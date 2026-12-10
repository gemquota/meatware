//! Milestones 021–050: hybrid interfaces, adaptive systems, and research platform primitives.
//! These are deterministic library components; browser-runtime integration remains separate.
use std::collections::{BTreeMap, VecDeque};

#[derive(Clone, Debug, PartialEq)]
pub struct Observation { pub subject:u64, pub channel:String, pub value:f64, pub step:u64 }
impl Observation { pub fn valid(&self)->bool{!self.channel.trim().is_empty()&&self.value.is_finite()} }
#[derive(Clone, Debug, PartialEq)]
pub struct HybridEntity { pub id:u64, pub x:f64, pub y:f64, pub mass:f64 }
impl HybridEntity { pub fn valid(&self)->bool{self.x.is_finite()&&self.y.is_finite()&&self.mass.is_finite()&&self.mass>=0.0} }
#[derive(Clone, Debug, PartialEq)]
pub struct FieldSample { pub x:usize,pub y:usize,pub value:f64 }
#[derive(Clone, Debug, PartialEq)]
pub struct CouplingContract { pub gain:f64,pub max_delta:f64 }
impl CouplingContract { pub fn transfer(&self,signal:f64)->Option<f64>{if !self.gain.is_finite()||!self.max_delta.is_finite()||!signal.is_finite()||self.gain<0.0||self.max_delta<0.0{return None}Some((signal*self.gain).clamp(-self.max_delta,self.max_delta))} }
#[derive(Clone, Debug, PartialEq)]
pub struct HybridSnapshot { pub step:u64,pub entities:Vec<HybridEntity>,pub field:Vec<f64> }
impl HybridSnapshot { pub fn validate(&self)->bool{self.entities.iter().all(HybridEntity::valid)&&self.field.iter().all(|v|v.is_finite())} }
#[derive(Clone, Debug, PartialEq)]
pub struct HybridSchedule { pub entity_period:u64,pub field_period:u64,pub step:u64 }
impl HybridSchedule { pub fn advance(&mut self)->Option<(bool,bool)>{if self.entity_period==0||self.field_period==0{return None}self.step=self.step.checked_add(1)?;Some((self.step%self.entity_period==0,self.step%self.field_period==0))} }
#[derive(Clone, Debug, PartialEq)]
pub struct ConservationLedger { pub initial:f64,pub sources:f64,pub sinks:f64,pub current:f64 }
impl ConservationLedger { pub fn residual(&self)->Option<f64>{if [self.initial,self.sources,self.sinks,self.current].iter().any(|v|!v.is_finite()){None}else{Some(self.initial+self.sources-self.sinks-self.current)}} pub fn balanced(&self,tol:f64)->bool{tol.is_finite()&&tol>=0.0&&self.residual().is_some_and(|r|r.abs()<=tol)} }
#[derive(Clone, Debug, PartialEq)]
pub struct SpatialProjection { pub origin_x:f64,pub origin_y:f64,pub cell_size:f64 }
impl SpatialProjection { pub fn project(&self,x:f64,y:f64)->Option<(i64,i64)>{if !self.cell_size.is_finite()||self.cell_size<=0.0||![x,y,self.origin_x,self.origin_y].iter().all(|v|v.is_finite()){return None}let a=((x-self.origin_x)/self.cell_size).floor();let b=((y-self.origin_y)/self.cell_size).floor();if a<i64::MIN as f64||a>i64::MAX as f64||b<i64::MIN as f64||b>i64::MAX as f64{None}else{Some((a as i64,b as i64))}} }
#[derive(Clone, Debug, PartialEq)]
pub struct HybridEvent { pub step:u64,pub kind:String,pub subject:u64,pub delta:f64 }
#[derive(Clone, Debug, Default, PartialEq)]
pub struct HybridEventLog { events:Vec<HybridEvent> }
impl HybridEventLog { pub fn append(&mut self,e:HybridEvent)->bool{if e.kind.trim().is_empty()||!e.delta.is_finite()||self.events.last().is_some_and(|p|e.step<p.step){return false}self.events.push(e);true} pub fn events(&self)->&[HybridEvent]{&self.events} }
#[derive(Clone, Debug, PartialEq)]
pub struct HybridExperiment { pub seed:u64,pub snapshots:Vec<HybridSnapshot> }
impl HybridExperiment { pub fn validate(&self)->bool{!self.snapshots.is_empty()&&self.snapshots.iter().all(HybridSnapshot::validate)&&self.snapshots.windows(2).all(|w|w[0].step<w[1].step)} }

#[derive(Clone, Debug, Default, PartialEq)]
pub struct MemoryStore { capacity:usize,items:VecDeque<Observation> }
impl MemoryStore { pub fn with_capacity(capacity:usize)->Self{Self{capacity,items:VecDeque::new()}} pub fn remember(&mut self,o:Observation)->bool{if self.capacity==0||!o.valid(){return false}if self.items.len()==self.capacity{self.items.pop_front();}self.items.push_back(o);true} pub fn recall(&self,subject:u64)->Vec<&Observation>{self.items.iter().filter(|o|o.subject==subject).collect()} }
#[derive(Clone, Debug, PartialEq)]
pub struct Perception { pub channels:Vec<String>,pub max_age:u64 }
impl Perception { pub fn select<'a>(&self,items:&'a [Observation],step:u64)->Vec<&'a Observation>{items.iter().filter(|o|o.valid()&&step.saturating_sub(o.step)<=self.max_age&&self.channels.contains(&o.channel)).collect()} }
#[derive(Clone, Debug, PartialEq)]
pub struct ActionProposal { pub actor:u64,pub action:String,pub magnitude:f64,pub issued_at:u64 }
impl ActionProposal { pub fn validate(&self,max:f64)->bool{!self.action.trim().is_empty()&&self.magnitude.is_finite()&&max.is_finite()&&max>=0.0&&self.magnitude.abs()<=max} }
#[derive(Clone, Debug, PartialEq)]
pub struct Goal { pub id:u64,pub target:f64,pub tolerance:f64 }
impl Goal { pub fn satisfied(&self,value:f64)->bool{self.target.is_finite()&&self.tolerance.is_finite()&&self.tolerance>=0.0&&value.is_finite()&&(value-self.target).abs()<=self.tolerance} }
#[derive(Clone, Debug, PartialEq)]
pub struct LearningSample { pub input:f64,pub target:f64 }
#[derive(Clone, Debug, PartialEq)]
pub struct AdaptiveModel { pub weight:f64,pub bias:f64,pub rate:f64 }
impl AdaptiveModel { pub fn predict(&self,x:f64)->Option<f64>{let y=self.weight*x+self.bias;if [self.weight,self.bias,x,y].iter().all(|v|v.is_finite()){Some(y)}else{None}} pub fn learn(&mut self,s:LearningSample)->bool{if !s.input.is_finite()||!s.target.is_finite()||!self.rate.is_finite()||self.rate<0.0{return false}let Some(p)=self.predict(s.input) else{return false};self.weight+=self.rate*(s.target-p)*s.input;self.bias+=self.rate*(s.target-p);self.weight.is_finite()&&self.bias.is_finite()} }
#[derive(Clone, Debug, PartialEq)]
pub struct Prediction { pub horizon:u64,pub expected:f64,pub uncertainty:f64 }
impl Prediction { pub fn valid(&self)->bool{self.expected.is_finite()&&self.uncertainty.is_finite()&&self.uncertainty>=0.0} }
#[derive(Clone, Debug, PartialEq)]
pub struct Counterfactual { pub baseline:f64,pub alternative:f64 }
impl Counterfactual { pub fn effect(&self)->Option<f64>{if self.baseline.is_finite()&&self.alternative.is_finite(){Some(self.alternative-self.baseline)}else{None}} }
#[derive(Clone, Debug, PartialEq)]
pub struct Message { pub sender:u64,pub recipient:u64,pub topic:String,pub payload:f64,pub step:u64 }
#[derive(Clone, Debug, Default, PartialEq)]
pub struct SignalRouter { routes:BTreeMap<String,Vec<u64>> }
impl SignalRouter { pub fn subscribe(&mut self,topic:impl Into<String>,recipient:u64)->bool{let t=topic.into();if t.trim().is_empty(){return false}let r=self.routes.entry(t).or_default();if r.contains(&recipient){false}else{r.push(recipient);r.sort_unstable();true}} pub fn recipients(&self,topic:&str)->&[u64]{self.routes.get(topic).map(Vec::as_slice).unwrap_or(&[])} }
#[derive(Clone, Debug, PartialEq)]
pub struct Vote { pub voter:u64,pub option:u64,pub weight:f64 }
#[derive(Clone, Debug, PartialEq)]
pub struct Decision { pub winner:Option<u64>,pub totals:BTreeMap<u64,f64> }
impl Decision { pub fn tally(votes:&[Vote])->Option<Self>{let mut totals=BTreeMap::new();for v in votes{if !v.weight.is_finite()||v.weight<0.0{return None}*totals.entry(v.option).or_insert(0.0)+=v.weight;}let winner=totals.iter().max_by(|a,b|a.1.total_cmp(b.1).then_with(||b.0.cmp(a.0))).map(|(k,_)|*k);Some(Self{winner,totals})} }
#[derive(Clone, Debug, PartialEq)]
pub struct Evaluation { pub score:f64,pub threshold:f64 }
impl Evaluation { pub fn passed(&self)->bool{self.score.is_finite()&&self.threshold.is_finite()&&self.score>=self.threshold} }
#[derive(Clone, Debug, PartialEq)]
pub struct Ablation { pub full_score:f64,pub reduced_score:f64 }
impl Ablation { pub fn contribution(&self)->Option<f64>{if self.full_score.is_finite()&&self.reduced_score.is_finite(){Some(self.full_score-self.reduced_score)}else{None}} }
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct PluginDescriptor { pub id:String,pub version:u32,pub inputs:Vec<String>,pub outputs:Vec<String> }
impl PluginDescriptor { pub fn valid(&self)->bool{!self.id.trim().is_empty()&&self.version>0&&!self.inputs.iter().chain(self.outputs.iter()).any(|s|s.trim().is_empty())} }
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct SchemaVersion { pub name:String,pub major:u16,pub minor:u16 }
impl SchemaVersion { pub fn compatible_with(&self,other:&Self)->bool{self.name==other.name&&self.major==other.major} }
#[derive(Clone, Debug, PartialEq)]
pub struct ExperimentPlan { pub id:u64,pub seed:u64,pub steps:u64,pub parameters:BTreeMap<String,f64> }
impl ExperimentPlan { pub fn valid(&self)->bool{self.steps>0&&!self.parameters.iter().any(|(k,v)|k.trim().is_empty()||!v.is_finite())} }
#[derive(Clone, Debug, Default, PartialEq)]
pub struct ExperimentQueue { plans:VecDeque<ExperimentPlan> }
impl ExperimentQueue { pub fn push(&mut self,p:ExperimentPlan)->bool{if !p.valid()||self.plans.iter().any(|q|q.id==p.id){return false}self.plans.push_back(p);true} pub fn pop(&mut self)->Option<ExperimentPlan>{self.plans.pop_front()} pub fn len(&self)->usize{self.plans.len()} pub fn is_empty(&self)->bool{self.plans.is_empty()} }
#[derive(Clone, Debug, PartialEq)]
pub struct DeterministicBatch { pub seed:u64,pub indices:Vec<u64> }
impl DeterministicBatch { pub fn new(seed:u64,count:usize)->Self{Self{seed,indices:(0..count as u64).collect()}} pub fn fingerprint(&self)->u64{self.indices.iter().fold(self.seed,|h,x|h.rotate_left(7)^x.wrapping_mul(0x9e3779b97f4a7c15))} }
#[derive(Clone, Debug, PartialEq)]
pub struct PerformanceSample { pub operations:u64,pub elapsed_ns:u64 }
impl PerformanceSample { pub fn throughput(&self)->Option<f64>{if self.elapsed_ns==0{None}else{Some(self.operations as f64*1e9/self.elapsed_ns as f64)}} }
#[derive(Clone, Debug, PartialEq)]
pub struct ScaleEstimate { pub baseline:f64,pub observed:f64,pub ratio:f64 }
impl ScaleEstimate { pub fn calculate(baseline:f64,observed:f64)->Option<Self>{if !baseline.is_finite()||!observed.is_finite()||baseline<=0.0||observed<0.0{None}else{Some(Self{baseline,observed,ratio:observed/baseline})}} }
#[derive(Clone, Debug, PartialEq)]
pub struct RunComparison { pub left:BTreeMap<String,f64>,pub right:BTreeMap<String,f64> }
impl RunComparison { pub fn deltas(&self)->Option<BTreeMap<String,f64>>{if self.left.keys().ne(self.right.keys()){return None}let mut d=BTreeMap::new();for(k,a)in &self.left{let b=self.right[k];if !a.is_finite()||!b.is_finite(){return None}d.insert(k.clone(),b-a);}Some(d)} }
#[derive(Clone, Debug, PartialEq)]
pub struct Hypothesis { pub statement:String,pub expected_direction:i8 }
impl Hypothesis { pub fn evaluate(&self,effect:f64)->Option<bool>{if self.statement.trim().is_empty()||!effect.is_finite()||![-1,0,1].contains(&self.expected_direction){None}else{Some(match self.expected_direction{1=>effect>0.0,-1=>effect<0.0,_=>effect==0.0})}} }
#[derive(Clone, Debug, PartialEq)]
pub struct ParameterSweep { pub name:String,pub values:Vec<f64> }
impl ParameterSweep { pub fn valid(&self)->bool{!self.name.trim().is_empty()&&!self.values.is_empty()&&self.values.iter().all(|v|v.is_finite())} }
#[derive(Clone, Debug, PartialEq)]
pub struct AuditReport { pub checks:Vec<(String,bool)> }
impl AuditReport { pub fn passed(&self)->bool{!self.checks.is_empty()&&self.checks.iter().all(|(n,_)|!n.trim().is_empty())&&self.checks.iter().all(|(_,ok)|*ok)} }
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct PlatformManifest { pub name:String,pub api_version:u32,pub capabilities:Vec<String> }
impl PlatformManifest { pub fn valid(&self)->bool{!self.name.trim().is_empty()&&self.api_version>0&&self.capabilities.iter().all(|c|!c.trim().is_empty())} }

#[cfg(test)]
mod tests {
use super::*;
#[test] fn hybrid_exchange_and_conservation_are_bounded(){let c=CouplingContract{gain:2.0,max_delta:3.0};assert_eq!(c.transfer(4.0),Some(3.0));let l=ConservationLedger{initial:10.0,sources:2.0,sinks:1.0,current:11.0};assert!(l.balanced(0.0));}
#[test] fn scheduler_and_projection_are_deterministic(){let mut s=HybridSchedule{entity_period:2,field_period:3,step:0};assert_eq!(s.advance(),Some((false,false)));assert_eq!(s.advance(),Some((true,false)));assert_eq!(s.advance(),Some((false,true)));let p=SpatialProjection{origin_x:0.0,origin_y:0.0,cell_size:2.0};assert_eq!(p.project(-0.1,2.1),Some((-1,1)));}
#[test] fn event_log_and_experiment_reject_invalid_order(){let mut l=HybridEventLog::default();assert!(l.append(HybridEvent{step:2,kind:"move".into(),subject:1,delta:1.0}));assert!(!l.append(HybridEvent{step:1,kind:"move".into(),subject:1,delta:1.0}));}
#[test] fn bounded_memory_perception_and_action_validation(){let mut m=MemoryStore::with_capacity(1);let o=Observation{subject:1,channel:"sight".into(),value:2.0,step:1};assert!(m.remember(o.clone()));assert_eq!(m.recall(1).len(),1);let p=Perception{channels:vec!["sight".into()],max_age:2};assert_eq!(p.select(&[o],2).len(),1);assert!(ActionProposal{actor:1,action:"move".into(),magnitude:1.0,issued_at:0}.validate(1.0));}
#[test] fn learning_prediction_and_counterfactual_are_numeric(){let mut m=AdaptiveModel{weight:0.0,bias:0.0,rate:0.1};assert!(m.learn(LearningSample{input:2.0,target:1.0}));assert!(m.predict(2.0).unwrap()>0.0);assert_eq!(Counterfactual{baseline:2.0,alternative:5.0}.effect(),Some(3.0));assert!(Prediction{horizon:2,expected:1.0,uncertainty:0.2}.valid());}
#[test] fn routing_and_decisions_are_stable(){let mut r=SignalRouter::default();assert!(r.subscribe("alarm",4));assert!(r.subscribe("alarm",2));assert_eq!(r.recipients("alarm"),&[2,4]);assert_eq!(Decision::tally(&[Vote{voter:1,option:7,weight:1.0},Vote{voter:2,option:3,weight:1.0}]).unwrap().winner,Some(3));}
#[test] fn evaluation_ablation_and_plugin_contracts(){assert!(Evaluation{score:0.8,threshold:0.5}.passed());assert_eq!(Ablation{full_score:0.9,reduced_score:0.4}.contribution(),Some(0.5));assert!(PluginDescriptor{id:"x".into(),version:1,inputs:vec![],outputs:vec![]}.valid());}
#[test] fn experiment_platform_is_reproducible_and_auditable(){let p=ExperimentPlan{id:1,seed:9,steps:10,parameters:BTreeMap::from([("gain".into(),0.2)])};let mut q=ExperimentQueue::default();assert!(q.push(p));assert_eq!(q.pop().unwrap().seed,9);assert_eq!(DeterministicBatch::new(7,4).fingerprint(),DeterministicBatch::new(7,4).fingerprint());assert_eq!(ScaleEstimate::calculate(2.0,4.0).unwrap().ratio,2.0);assert_eq!(RunComparison{left:BTreeMap::from([("x".into(),1.0)]),right:BTreeMap::from([("x".into(),2.0)])}.deltas().unwrap()["x"],1.0);assert!(Hypothesis{statement:"positive".into(),expected_direction:1}.evaluate(2.0).unwrap());assert!(ParameterSweep{name:"rate".into(),values:vec![0.1,0.2]}.valid());assert!(AuditReport{checks:vec![("ci".into(),true)]}.passed());assert!(PlatformManifest{name:"meatware".into(),api_version:1,capabilities:vec!["replay".into()]}.valid());}
}
