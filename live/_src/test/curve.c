#include <stdio.h>
#include <stdlib.h>
#include <math.h>
static unsigned long long s=88172645463325252ULL;static double R(){s^=s<<13;s^=s>>7;s^=s<<17;return (s>>11)*1.1102230246251565e-16;}
static double G(){return sqrt(-2*log(R()+1e-300))*cos(6.283185307*R());}
#define N 60000
static double P[N][6];
static void rough(double*p,int ax,double sg){double v=sqrt(p[3]*p[3]+p[4]*p[4]+p[5]*p[5]),c=sqrt(R()),t=sqrt(1-c*c),f=6.283185307*R();p[3+ax]=sg*c*v;p[3+(ax+1)%3]=t*cos(f)*v;p[3+(ax+2)%3]=t*sin(f)*v;}
int main(){double A=5,us[]={3,5,8,12,20,35,60,100,170,300,500,800,1300,2000};for(int q=0;q<14;q++){double u=us[q]/21.64,V=20/sqrt(3),E=0;for(int i=0;i<N;i++){P[i][0]=R()*10;P[i][1]=R()*A;P[i][2]=R()*A;for(int j=3;j<6;j++){P[i][j]=G()*V;E+=P[i][j]*P[i][j];}}
double k=sqrt(400*N/E);for(int i=0;i<N;i++)for(int j=3;j<6;j++)P[i][j]*=k;double L=10,dt=1./600;while(L<15){double L0=L;L=fmin(15,L+u*dt);double w=(L-L0)/dt;for(int i=0;i<N;i++){double*p=P[i];for(int j=0;j<3;j++)p[j]+=p[3+j]*dt;if(p[0]>L&&p[3]>w){p[3]=2*w-p[3];p[0]=2*L-p[0];}if(p[0]<0){p[0]=-p[0];rough(p,0,1);}for(int j=1;j<3;j++){if(p[j]<0){p[j]=-p[j];rough(p,j,1);}else if(p[j]>A){p[j]=2*A-p[j];rough(p,j,-1);}}}}
E=0;for(int i=0;i<N;i++)E+=P[i][3]*P[i][3]+P[i][4]*P[i][4]+P[i][5]*P[i][5];printf("[%g,%.1f],",us[q],300*E/N/400);fflush(stdout);}puts("");}
