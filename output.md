
----------------Page (0) Break----------------
Processing Uploaded Videos                        .....................................................   108
Refactoring to Job Middleware                        .................................................   104
That Service Is Not Even Responding                           .........................................   101
Dealing With an Unstable Service                          ...............................................   93
Limiting Job Rate            ......................................................................     91
Limiting Job Concurrency                    ...........................................................    87
Dealing With API Rate Limits                      ......................................................    82
Sending Monthly Invoices                     ..........................................................     77
Spike Detection            ........................................................................     73
Selling Conference Tickets                    .........................................................    69
Monitoring the Refunding Process                           ..............................................    66
Batch Refunding Invoices                    ...........................................................    61
Preventing a Double Refund                       .......................................................   55
Canceling a Conference                   .............................................................    47
Provisioning a Forge Server                   ........................................................    41
Sending Webhooks                   ...................................................................    37
Canceling Abandoned Orders                         .....................................................   32
Retrying a Verification Job                  .........................................................    27
High Priority Jobs             ......................................................................     22
Sending Email Verification Messages                           ...........................................   15
Cookbook           .......................................................................................     14
Why Use a Message Queue?                          ......................................................    12
Queues in Laravel              .......................................................................    8
Key Components                 ........................................................................     5
Queues 101            ......................................................................................      4
Table of Contents
----------------Page (1) Break----------------
Closing      ..........................................................................................      224
Horizon Configurations                   ............................................................     221
Connection Configurations                     .......................................................   219
Job Configurations               ..................................................................     216
Worker Configurations                  ............................................................     211
Reference         .....................................................................................     210
The Command Bus                  ..................................................................     203
Designing Reliable Queued Jobs                         ................................................    196
Handling Queues on Deployments                              ............................................    192
Managing Job Attempts                    ...........................................................    186
Serverless Queues on Vapor                       .....................................................   183
Dealing With Redis                ..................................................................     180
Choosing The Right Queue Driver                          ..............................................    174
Dealing With Failure                ................................................................     168
Scaling With Laravel Horizon                      ....................................................    160
Scaling Workers             ......................................................................     155
Keeping the Workers Running                        ..................................................    149
Choosing the Right Machine                       .....................................................   143
A Guide to Running and Managing Queues                                    .......................................   142
Sending Deployment Notifications                           ............................................    138
Rewarding Loyal Customers                       .....................................................    133
Message Aggregation                  ..............................................................     126
Generating Complex Reports                         ....................................................    119
Provisioning a Serverless Database                          ............................................    113
----------------Page (2) Break----------------
4
our applications.
queues are used in Laravel, and understand why we need to use queues in
In this part, we will explore the key components of a queue system, see how
exception.
Every good technical book starts with a crash course, and this one is no
Queues 101
----------------Page (3) Break----------------
5
];
      'Deploy'
      'RunTests'     ,
      'DownloadProject'        ,
$queue = [
enqueue(    'Deploy'    );
be added to the end of the queue:
enqueue
This queue contains two messages. We can                                               a new message and it'll
];
      'RunTests'
      'DownloadProject'        ,
$queue = [
Let me show you a queue in action:
quite confusing.
That's the definition you find in most Computer Science books, and it can be
one end, and can only be removed from the other end.
A queue is a linear data structure in which elements can be added to
Queues
Let's start by exploring each of these components.
A queue system has 3 main components; queues, messages, and workers.
Key Components
----------------Page (4) Break----------------
6
Here's an example worker:
the call-to-action.
A worker is a long-running process that dequeues messages and executes
Workers
and the call to action is extracted.
A message body contains a string, this string is interpreted by the receiver
sender is.
message is sent, and the message receiver doesn't need to know who the
The message sender doesn't need to worry about what happens after the
application.
from one application and it triggers an action in a completely different
your application and it triggers an action in another part. Or you send it
A message is a call-to-action trigger. You send a message from one part of
Messages
first message that gets processed.
what it means, now you know it means the first message in the queue is the
If you ever heard the term "first-in-first-out (FIFO)" and didn't understand
];
      'Deploy'
      'RunTests'     ,
$queue = [
$message = dequeue();            // == DownloadProject
the queue:
dequeue
We can also                         a message and it'll be removed from the beginning of
----------------Page (5) Break----------------
7
faster your messages get dequeued.
You can start as many workers as you want; the more workers you have, the
Once you start a worker, it'll keep dequeuing messages from your queue.
}
    );
        $message
    processMessage(
    $message = dequeue();
while   ( true  ) {
----------------Page (6) Break----------------
8
);
      new  SendInvoice(      1)
Queue::push(
use  Illuminate     \Support   \Facades   \Queue  ;
Laravel allows you to enqueue class instances:
able to identify the action that needs to be triggered. For that reason,
Enqueuing raw string messages like this is not very useful. Workers won't be
payload
 field.
jobs
row in the                table with the message "Send invoice #1" stored in the
pushRaw()
If you're using the database queue driver, calling                                                  will add a new
Queue::pushRaw(       'Send invoice #1'        );
use  Illuminate     \Support   \Facades   \Queue  ;
Queue
basic method is using the                             facade:
Enqueuing messages in Laravel can be done in several ways, and the most
Amazon SQS
Redis
Beanstalkd
Database
multiple drivers for storing messages:
Laravel ships with a powerful queue system right out of the box. It supports
Queues in Laravel
----------------Page (7) Break----------------
9
handle()
When a worker dequeues this job, it will execute the                                                     method.
}
    }
            // Execute the job logic.
      {
      public    function     handle   ()
    }
      {
      public    function     __construct     ()
      use  SerializesModels        ;
      use  Queueable    ;
      use  InteractsWithQueue         ;
      use  Dispatchable      ;
{
class   SendInvoice      implements      ShouldQueue
namespace     App \Jobs  ;
That job will look like this:
SendInvoice                  app/Jobs
This command will create a                                          job inside the                          directory.
php artisan make:job SendInvoice
create a new job in your application, you may run this artisan command:
Laravel refers to a message that contains a class instance as a "Job". To
to trigger the action.
message, they will be able to extract the object and call the proper method
a string payload for the message body. When workers dequeue that
When you enqueue an object, the queue manager will serialize it and build
instead of "dequeue".
Notice:     Laravel uses the term "push" instead of "enqueue", and "pop"
----------------Page (8) Break----------------
10
dispatch()
You can also use the                                   static method on the job class:
);
      new  SendInvoice(      1)
Bus::dispatch(
use  Illuminate     \Support   \Facades   \Bus ;
Bus
Or you can use the                    facade:
);
      new  SendInvoice(      1)
dispatch(
bus under the hood:
dispatch()
Here's an example of using the                                          helper which uses the command
Queue::push()
jobs instead of the                                       method.
Throughout this book, we're going to use the command bus to dispatch our
functionalities that I'm going to show you later.
queue. Dispatching through the command bus allows us to use several
Laravel ships with a command bus that can be used to dispatch jobs to the
The Command Bus
the method name.
__invoke              handle
Notice:     Starting Laravel 8.0, you can use                                     instead of                    for
Inside that method, you should put all your business logic.
----------------Page (9) Break----------------
11
the time the worker process is alive. We'll talk more about that later.
gain as your server will have to bootstrap the application only once during
Re-using the same instance of your application has a major performance
}
    $app->process($job);
    $job = $app->dequeue();
while   ( true  ) {
$app =    require_once       __DIR__   .'/bootstrap/app.php'          ;
checking the queue for jobs to process.
This command will bootstrap an instance of your application and keep
php artisan queue:work
To start a worker, you need to run the following artisan command:
Starting A Worker
transferred to the job instance automatically.
dispatch()
Notice:     Arguments passed to the static                                           method will be
SendInvoice::dispatch(           1);
----------------Page (10) Break----------------
12
service is back online.
temporarily, you can configure the job to retry after some time until this
For example, if your job interacts with an external service and it went down
manually intervene.
keeps failing, the queue manager will put it in safe storage so you can
of failure, you can configure your jobs to be retried several times. If the job
Queue systems are built to persist jobs until they are processed. In the case
Fault Tolerance
while your server works on sending the invoice in the background.
can just send a success response so the user continues using the application
with a third-party mail service before they can complete a purchase. You
For example, a user doesn't have to wait until your server communicates
continue using your application.
your users to wait for certain actions to be performed before they can
The most common reason for using a message queue is that you don't want
Better User Experience
Here's how this can be useful:
other parts of the application can read those messages and execute them.
communication. Your application can send messages to the queue, and
Remember that queuing is a technique for indirect program-to-program
Why Use a Message Queue?
----------------Page (11) Break----------------
13
order. You can also limit the number of jobs running concurrently.
With queues, you can ensure that certain jobs will be processed in a specific
Ordering and Rate Limiting
guarantee faster processing.
tune your queues to process these smaller tasks in parallel which will
Batching a large task into several smaller tasks is more efficient. You can
Batching
eventually be processed.
resources and your jobs will be consumed slower but you know they'll
Allocate more resources and your jobs will be consumed faster, limit those
can control the rate at which your workers consume jobs.
more resources all the time even when there's no load. With queues, you
For applications with unpredictable load, it's a waste of money to allocate
Scalability
----------------Page (12) Break----------------
14
and technique we meet on our way.
While doing this, I'm going to explain every queue configuration, gotcha,
framework users for the past four years.
building products at Laravel and others collected while supporting the
solutions that actually run in production. These are challenges I met while
In this part, we will walk through several real-world challenges with
Cookbook
----------------Page (13) Break----------------
15
have to communicate with the mailing service provider and wait for a
Sending the email message might take several seconds as our server will
address before they can log in.
display a message asking the user to check their inbox and verify the email
pending_verification
In the login view, we check the                                                              query parameter and
/login
and redirect the user to the                               route.
email_verified = false
. After that, we send the verification email message
After validating the user input, we add the user to the database and set
}
      return    redirect(     '/login?pending_verification=true'                 );
    Mail::to($user)->send(...);
    ]);
            'email_verified'         =>   false
        ...,
    $user = User::create([
      $this  ->validate(...);
{
function     store  ()
The sign-up controller action may look like this:
email address.
a link. When the user clicks on that link, we'll know they have access to that
To verify an email address, the application will have to send a message with
sure the user-provided email address is theirs.
amount of friction is key. However, some friction is necessary, like making
When it comes to onboarding users to an application, providing the least
Sending Email Verification Messages
----------------Page (14) Break----------------
16
database
:
QUEUE_CONNECTION                                      .env
the                                    environment variable inside the                               file and set it to
Finally, let's configure Laravel to use the database queue driver. We will edit
created.
jobs
If you check your database after this step, you will find the                                              table
php artisan migrate
migrate
Now let's run the                            command:
database/migrations
inside the                                            directory.
CreateJobsTable
Running this artisan command will create a                                                             migration
php artisan queue:table
jobs
migration that creates the                          database table:
set up and gives us a high level of visibility. To begin, we need to create the
For this challenge, we're going to use the database queue driver. It's easy to
Configuring the Queue
worker.
To achieve this, we're going to configure the queue, create a job, and start a
background.
to the login screen right away and send the email message in the
notion that the application is slow. It'll be great if we can redirect the user
the application isn't the best user experience as it might give them the
Forcing the user to wait several seconds during their first interaction with
/login
they get redirected to the                              route and see a meaningful message.
response. The user will have to wait until this communication occurs before
----------------Page (15) Break----------------
17
}
    }
            //
      {
      public    function     handle   ()
    }
            //
      {
      public    function     __construct     ()
      use  SerializesModels        ;
      use  Queueable    ;
      use  InteractsWithQueue         ;
      use  Dispatchable      ;
{
class   SendVerificationMessage            implements      ShouldQueue
use  Illuminate     \Queue  \SerializesModels        ;
use  Illuminate     \Queue  \InteractsWithQueue         ;
use  Illuminate     \Foundation     \Bus \Dispatchable      ;
use  Illuminate     \Contracts    \Queue  \ShouldQueue     ;
use  Illuminate     \Bus \Queueable    ;
namespace     App \Jobs  ;
look like this:
app/jobs/SendVerificationMessage.php
The job will be created in                                                                                      , and will
php artisan make:job SendVerificationMessage
SendVerificationMessage
Next, we're going to create a                                                                  job:
Creating and Dispatching the Job
QUEUE_CONNECTION=database
----------------Page (16) Break----------------
18
SendVerificationMessage
 job to the queue.
If you run this controller action, the command bus will send the
}
      return    redirect(     '/login?pending_verification=true'                 );
    SendVerificationMessage::dispatch($user);
    ]);
            'email_verified'         =>   false
        ...,
    $user = User::create([
      $this  ->validate(...);
{
function     store  ()
static method:
dispatch()
To dispatch this job from the controller, we're going to use the 
}
      $this  ->user = $user;
{
public    function     __construct     (User $user)
public    $user;
Now we need to pass the user instance to the job constructor:
}
    Mail::to(      $this  ->user)->send(...);
{
function     handle   ()
handle()
from the controller to the                                  method of the job:
Mail::send()
To send the email from within the job, we will move the call to 
----------------Page (17) Break----------------
19
processed by the worker inside your terminal window:
Once you run this command, you will see information about the jobs being
php artisan queue:work
To start processing those jobs, we need to start a worker:
jobs that resulted from different users signing up.
jobs
Meanwhile, the job is sitting in the                              database table along with other
/login
redirect the user to the                           route so they don't have to wait.
At this point, we managed to dispatch the job to the database queue and
Starting a Worker
SendVerificationMessage
 instance we sent.
that contains information about our job and a serialized version of the
payload
The                   field contains the queued job we just sent, it's a JSON string
}
      "created_at"      :  1591425946
      "available_at"       :  1591425946     ,
      "reserved_at"      :  null  ,
      "attempts"     :   ,
0
      "payload"    :  "{...}"   ,
      "queue"   :  "default"    ,
      "id"  :  1,
{
jobs
When we check the                          table, we are going to see the following record:
----------------Page (18) Break----------------
20
If we have 3 workers running and the queue is filled with jobs, we will have
open multiple terminal windows. One for each worker.
Notice:     To run multiple workers on your local machine, you need to
php artisan queue:work
php artisan queue:work
php artisan queue:work
more jobs in parallel, we'll need to start more workers:
Each worker can only process a single job at any given time. To process
To solve this problem we will have to process those jobs in parallel.
previous messages in the queue are processed.
receive the verification message. That message won't be sent until all the
sent, a new user signing up will have to wait for a long time before they
Right now if the queue is filled with verification messages that need to be
Running Jobs Concurrently
which will run our code for sending the email message.
handle()
Once the worker picks a job up, it's going to execute the                                                      method
3
 and so on...
ID = 1                                       ID = 2         ID =
The job with                     was processed first, then the one with                                       , then 
[2020-03-06 06:57:19][3] Processed:  App\Jobs\SendVerificationMessage
[2020-03-06 06:57:17][3] Processing: App\Jobs\SendVerificationMessage
[2020-03-06 06:57:17][2] Processed:  App\Jobs\SendVerificationMessage
[2020-03-06 06:57:16][2] Processing: App\Jobs\SendVerificationMessage
[2020-03-06 06:57:16][1] Processed:  App\Jobs\SendVerificationMessage
[2020-03-06 06:57:14][1] Processing: App\Jobs\SendVerificationMessage
----------------Page (19) Break----------------
21
the queue for new jobs.
Having more workers running speeds up the consumption of jobs and clears
3 jobs being processed at any given time.
----------------Page (20) Break----------------
22
queue = default
Having                                    instructs Laravel to push jobs to a queue named
];
    ]
        ],
                  'retry_after'       =>   90 ,
                  'queue'    =>   'default'    ,
                  'table'    =>   'jobs'   ,
                  'driver'     =>   'database'     ,
            'database'      => [
      'connections'       => [
return    [
file, you'll see the following:
config/queue.php
If you take a look at the database queue connection in the 
Dispatching to Multiple Queues
default queue—, and finally give that queue a higher priority.
configure our workers to consume jobs from that queue—besides the
ProcessPayment
To do that, we need to push all                                                  jobs to a special queue,
first before others.
ProcessPayment
higher priority. We need to tell our workers to process                                                                  jobs
Sending verification messages can wait, but processing payments has a
jobs are processed.
SendVerificationMessage
workers won't pick that job up until all previous 
SendVerificationMessage                              ProcessPayment
 jobs and we push a                                           job, the
But even with multiple workers running, if the queue is filled with
need to start more workers.
In the previous challenge, we learned that in order to process jobs faster we
High Priority Jobs
----------------Page (21) Break----------------
23
-queue
 option configured:
-
We'll do this by terminating those workers and starting new ones with the 
payments
Let's instruct our workers to process jobs from the                                                   queue as well.
default
jobs from the                         queue by default.
challenge, we had a few workers running. These workers are processing
default
queue while all the other jobs are in the                                         queue. And in the previous
ProcessPayment                        payments
At this point, we have all our                                              jobs stored in the 
Processing Jobs from Multiple Queues
automatically.
payments
job is dispatched, Laravel will send it to the                                          queue
onQueue('payments')
to call                                          when dispatching the job. Each time this
public
Notice:     By defining a queue as a                              property, you no longer need
}
      public    $queue =      'payments'     ;
{
class   ProcessPayment        implements      ShouldQueue
namespace     App \Jobs  ;
payments
to                 :
$queue
Alternatively, you can set a                              public property in the job class and set it
ProcessPayment::dispatch($payment)->onQueue(                      'payments'     );
need to explicitly instruct Laravel to do so while dispatching the job:
ProcessPayment                        payments
To enqueue our                                         jobs in a separate                             queue, we'll
default
 and workers to process jobs from that same queue.
----------------Page (22) Break----------------
24
is cleared.
default                                      payments
Jobs from the                          queue will not be processed until the                                          queue
other queues.
payments
loop, the worker will also check the                                        queue first before looking into
was available, it will be processed and then a new loop starts. On that new
payments
 queue in our example— and attempts to pop a job from it. If a job
On each loop, the worker checks the first queue in the list—which is the
}
      return    null  ;
    }
        }
                  return    $job;
            if  ($job = $queue->pop()) {
      foreach   ($queues     as  $queue) {
function     getNextJob     ($queues)     {
}
    }
        $job->run();
      if  ($job = getNextJob($queues)) {
while   ( true  ) {
);
    $workCommand->getOption(              'queue'   )
$queues = explode(         ',' ,
version of the worker loop:
To give you an idea on how this works, let's take a look at a simplified
default                   payments
and                   queues with the                             queue having a higher priority.
payments
This will instruct the worker to pop—or dequeue—jobs from the 
php artisan queue:work --queue=payments,default
----------------Page (23) Break----------------
25
php artisan queue:work --queue=default,payments
php artisan queue:work --queue=payments,default
To do this, we'll start our workers with these configurations:
way.
should always try to use all available workers in the most efficient
Notice:     Running workers consume memory and CPU cycles. We
queue is empty.
instruct the workers to process jobs from the other queue if their main
payments
 queue is full, the second worker will stay idle. It's better if we
default
One thing with this though; if the                                    queue is empty while the
default
jobs from the                         queue.
payments
processing jobs from the                                  queue while another worker is processing
Having these two workers running ensures there's always a worker
php artisan queue:work --queue=default
php artisan queue:work --queue=payments
queue, you can configure a separate worker for each one:
you want to be sure there's always a worker processing jobs from each
In most production cases I've seen, this was never a problem. However, if
not run at all.
queue is always filled with jobs, jobs from queues with lower priority may
payments
configure the queue priority for each worker. However, if the 
--queue=payments,default                  queue:work
Using                                                     in the                         command allowed us to
Using Separate Workers for Different Queues
----------------Page (24) Break----------------
26
payments
otherwise, it'll start looking at the                                     queue.
default
second worker will consume jobs from the                                              queue if it's busy;
default
long as it has jobs; if not, it'll consume jobs from the                                             queue. The
payments
Now, the first worker is going to consume jobs from the                                                        queue as
----------------Page (25) Break----------------
27
php artisan queue:retry             300
provide the failed job's ID:
queue:retry
To retry this job, you need to call the                                              artisan command and
Retrying Manually and Automatically
}
      "failed_at"     :  1591425946
      "exception"     :  "..."  ,
      "payload"    :  "{...}"   ,
      "queue"   :  "default"    ,
      "connection"      :  "database"     ,
      "uuid"   :  "..."  ,
      "id"  :  300 ,
{
The record in that table may look like this:
failed_jobs
 database table.
thrown and the job will fail. Laravel stores a record of failed jobs in a
If the mailing service provider had a temporary outage, an exception will be
}
    Mail::to(      $this  ->user)->send(...);
{
function     handle   ()
SendVerificationMessage
method of the                                                          job currently looks like this:
handle()
We're still looking into configuring the email verification jobs. The 
Retrying a Verification Job
----------------Page (26) Break----------------
28
try for 10 times:
ProcessPayment
tries for each job. For example, we can configure the                                                                 job to
$tries
Using the                     property, we can even configure a different number of
}
      public    $tries =      3;
{
class   SendVerificationMessage            implements      ShouldQueue
namespace     App \Jobs  ;
$tries
a               public property to the class:
Alternatively, we can configure the number of tries on a job level by adding
if they fail to complete.
all jobs consumed by this worker are going to be attempted exactly 3 times
--tries
By using the                       option on the worker and setting it to attempt 3 times,
Job-Specific Tries
while there are more attempts available.
This works by dispatching the job back to the queue if it fails to complete
This worker is going to attempt a job 3 times before it considers it a failure.
php artisan queue:work --tries=               3
--tries
To do that, we need to start our worker with the                                                option:
failed jobs a few times before it marks it as failed.
queue:retry
. It would be more convenient to configure the worker to retry
will keep waiting for the verification email message until you manually run
Being able to manually retry jobs is great; but now if the job fails, the user
----------------Page (27) Break----------------
29
$backoff
a                   public property in the job class:
recover from its temporary outage, we're going to delay the tries by setting
To control the amount of time we give to our mailing service provider to
queue.
busy the queue is and the number of workers consuming jobs from that
This could happen in a few minutes or a few milliseconds depending on how
up again by a worker.
dispatch the job back to the queue. That newly dispatched job will be picked
If a job fails to complete and multiple tries were configured, the worker will
Delaying Tries
job will be attempted 3 times, including the first run.
tries=3
Notice:     A "try" translates to an attempt. Having                                          means this
and only configure specific jobs to retry multiple times.
-tries
 option from the worker command and let it fail jobs on the first retry
--tries                                                  -
specified in the                        worker option. With that in mind, we can omit the 
$tries
Whatever value we use in the                                   public property will override the value
}
      public    $tries =      10 ;
{
class   ProcessPayment        implements      ShouldQueue
namespace     App \Jobs  ;
----------------Page (28) Break----------------
30
after each attempt:
the mailing service to recover. It might be a good idea to increase the delay
If a job fails for a second time, 60 seconds might not be                                    not enough           time for
Exponential Backoffs
22:11:00
attempt will occur at                               or after.
22:10:00
seconds as well. So if the second attempt failed at                                                 , the third
If the job was to be attempted a third time, it'll be delayed for another 60
recover.
22:10:00
 or after. That gives the mailing provider 60 seconds—or more—to
22:09:00
So if the job fails to complete at                                  , the workers will only try it at
seconds on each failure.
By doing this, we're instructing our workers to retry this job after 60
--delay
called                 .
$retryAfter             --backoff
called                          and the                        worker command option was
$backoff
Notice:     In Laravel versions prior to 8.0, the                                     property was
}
      public    $backoff =       60 ;
      public    $tries =      3;
{
class   SendVerificationMessage            implements      ShouldQueue
namespace     App \Jobs  ;
----------------Page (29) Break----------------
31
forward.
seconds after the first attempt, and 120 seconds for each attempt going
This will delay attempting all failing jobs processed by this worker for 60
php artisan queue:work --backoff=60,120
You can also configure backoff on a worker level:
seconds as well.
$tries = 4
Notice:     If you have                           , the fourth attempt will be delayed 120
Third Run At:  22:12:00
Second Run At: 22:10:00
First Run At:  22:09:00
seconds. The timings for the job attempts may look like this:
the job 60 seconds the first time, but then delay the second retry 120
Using an exponential backoff, we instructed the worker to delay retrying
}
      public    $backoff = [      60 ,  120 ];
      public    $tries =      3;
{
class   SendVerificationMessage            implements      ShouldQueue
namespace     App \Jobs  ;
----------------Page (30) Break----------------
32
DateTimeInterface
You can also set the delay using a                                                        implementation:
seconds (1 hour); workers will not process this job before the hour passes.
MonitorPendingOrder
 job will be pushed to the queue with a delay of 3600
delay(3600)                  dispatch()
By chaining the                                  method after                               , the
}
    }
        MonitorPendingOrder::dispatch($order)->delay(                          3600  );
        ]);
                  // ...
                  'status'     => Order::PENDING,
        $order = Order::create([
      {
      public    function     store  ()
{
class   CheckoutController
Let's see how such a job can be dispatched from the controller action:
Delay Processing a Job
automatically if it wasn't completed by then.
process. This job will check the order status after                               an hour      and cancel it
To do this, we're going to schedule a job once a user starts the checkout
reserved items back into stock so other people can order them.
order—they never canceled or checked out—you will want to release the
you want to reserve these items for them. However, if a user abandoned an
When users add items to their shopping cart and start the checkout process,
Canceling Abandoned Orders
----------------Page (31) Break----------------
33
about their order before completely canceling it. So let's send an SMS every
It might be a good idea to send the user an SMS notification to remind them
Sending Users a Reminder Before Canceling
Finally, we're going to cancel the order if it was still pending.
queue.
make the worker consider the job as successful and remove it from the
handle()                  return
or confirmed and just return from the                                            method. Using                        will
When the job runs—after an hour—, we'll check if the order was canceled
}
      $this  ->order->markAsCanceled();
    }
            return   ;
            $this  ->order->status == Order::CANCELED) {
      if  ( $this  ->order->status == Order::CONFIRMED ||
{
public    function     handle   ()
handle()
Here's a quick look inside the                                   method of that job:
hours after it was enqueued.
release()
. You should also know that SQS stores the job for only 12
minutes first and then keep releasing the job back to the queue using
minutes. If you want to delay jobs for more, you'll need to delay for 15
Warning:         Using the SQS driver, you can only delay a job for 15
);
    now()->addHour()
MonitorPendingOrder::dispatch($order)->delay(
----------------Page (32) Break----------------
34
dispatching. The job will be released back to the queue and workers will run
release()                                          delay()
Using                        inside a job has the same effect as using                                        while
}
    );
        now()->addMinutes(             15 )
      $this  ->release(
    SMS::send(...);
    }
            return   ;
            $this  ->order->markAsCanceled();
      if  ( $this  ->order->olderThan(         59 ,  'minutes'    )) {
    }
            return   ;
            $this  ->order->status == Order::CANCELED) {
      if  ( $this  ->order->status == Order::CONFIRMED ||
{
public    function     handle   ()
release the job back to the queue with a 15-minute delay.
If we're still within the hour period, then we'll send an SMS reminder and
order.
When the job runs, we want to check if an hour has passed and cancel the
);
    now()->addMinutes(           15 )
MonitorPendingOrder::dispatch($order)->delay(
of an hour:
To do this, we're going to delay dispatching the job for 15 minutes instead
after 1 hour.
15 minutes until the user completes the checkout or we cancel the order
----------------Page (33) Break----------------
35
period passes. If the queue is busy and not enough workers are running, our
There's no guarantee workers will pick the job up exactly after the delay
A Note on Job Delays
}
      return   ;
      $this  ->order->status == Order::CANCELED) {
if  ( $this  ->order->status == Order::CONFIRMED ||
handle()
This is because we have this check at the beginning of the                                                       method:
no SMS will be sent.
be deleted from the queue when it runs on the attempt at 30 minutes and
If the user confirmed or canceled the order say after 20 minutes, the job will
60 minutes after checkout
45 minutes after checkout
30 minutes after checkout
15 minutes after checkout
This job will now run:
}
      public    $tries =      4;
{
class   MonitorPendingOrder          implements      ShouldQueue
$tries
We need to make sure our job has enough                                              to run 4 times:
Every time the job is released back to the queue, it'll count as an attempt.
Ensuring the Job Has Enough Attempts
it again after 15 minutes.
----------------Page (34) Break----------------
36
will be available to run it.
possible. This way, by the time the job becomes available, a worker process
need to make sure you have enough workers to empty the queue as fast as
To increase the chance of your delayed jobs getting processed on time, you
reminders before canceling the order.
MonitorPendingOrder
 job may not run enough times to send the 3 SMS
----------------Page (35) Break----------------
37
code.
Always set a reasonable timeout when making requests from your
prevent the job from getting stuck waiting indefinitely for a response.
Notice:     We configure a 5-second timeout on the client. This will
}
    }
        );
                  $this  ->event->data
                  $this  ->integration->url,
        $response = Http::timeout(                 5)->post(
      {
      public    function     handle   ()
      // ...
{
class   SendWebhook      implements      ShouldQueue
use  Illuminate     \Support   \Facades   \Http  ;
to send requests to the integration URL:
SendWebhook
Inside the                             job, we're going to use Laravel's built-in HTTP client
SendWebhook::dispatch($integration, $event);
occur, the application calls a webhook URL configured by the integration:
integrations to subscribe to specific events. When any of these events
A webhook is a method to extend applications by allowing 3rd party
Sending Webhooks
----------------Page (36) Break----------------
38
based on our exponential backoff. But there's an easier way:
could do the math and calculate how many attempts a full day can allow
We want to keep retrying the job for a maximum of 24 hours, right? We
Configuring Job Expiration
Third run:  release(          45 );  // 15 * 3
Second run: release(          30 );  // 15 * 2
First run:  release(          15 );  // 15 * 1
with an increasing delay, here's how the delays will look like:
What's happening in this job is that we release the job back to the queue
attempts()                1
has been attempted. If it's the first run,                                            will return        .
attempts()
Notice:     The                        method returns the number of times the job
}
    );
        now()->addMinutes(             15  *  $this  ->attempts())
      $this  ->release(
if  ($response->failed()) {
$response = Http::timeout(...)->post(...);
with an exponential backoff:
First, let's catch an error response and release the job back to the queue
specific number of times, we want to retry it for a maximum of 24 hours.
several times before marking it as failed. But instead of retrying the job for a
If we receive a response status that's not 2xx, we want to retry the job
Handling Request Errors
----------------Page (37) Break----------------
39
developer of the integration so they can react.
Laravel will mark the job as failed. In that case, we want to notify the
If the HTTP request for the webhook kept failing for more than 24 hours,
Handling Job Failure
Now Laravel will not fail this job based on the number of attempts.
}
      public    $tries =       ;
0
{
class   SendWebhook      implements      ShouldQueue
$tries
0
set the                  public property to               :
times since we already have an expiration in place. To do this, we need to
worker. In our case, we want this job to retry for an unlimited number of
But remember, only one attempt is allowed by default when you start a
the expiration will not be re-calculated.
method when the job is first dispatched. If you release the job back,
retryUntil()
Warning:         The expiration is calculated by calling the 
an expiration date for the job. In this case, the job will expire after 24 hours.
retryUntil()
Adding a                               public method to our job class instructs Laravel to set
}
    }
            return    now()->addDay();
      {
      public    function     retryUntil     ()
{
class   SendWebhook      implements      ShouldQueue
----------------Page (38) Break----------------
40
failed()
In other words,                            is called when the worker is done retrying this job.
MaxAttemptsExceededException
 exception.
failed()
expiration time, the worker is going to call this                                              method and pass a
When a job exceeds the assigned number of attempts or reaches the
}
    }
        )->send(...);
                  $this  ->integration->developer_email
        Mail::to(
      {
      public    function     failed   (Exception $e)
      // ...
{
class   SendWebhook      implements      ShouldQueue
failed()
To do this, we're going to add a                                     public method to our job class:
----------------Page (39) Break----------------
41
Here's how the job may look:
ProvisionServer
dispatch a                                     job to the queue.
is_ready = false
 to indicate that this server is not usable yet. Then, we
First, we create a record in our database to store the server and set
}
    ProvisionServer::dispatch($server, request(                       'server_payload'        ));
    ]);
            'forge_server_id'         =>   null
            'is_ready'      =>   false  ,
    $server = Server::create([
{
public    function     store  ()
store()
Here's how the                          controller action may look:
storage when the server is ready.
it. So, we'll need to keep checking the server status and update our local
Forge will continue provisioning the server for a few minutes after creating
then we'll receive the server ID in the response.
/servers
to the                     endpoint. The request is going to take a few seconds and
To provision a Forge server using the API, we need to send a POST request
Provisioning a Forge Server
----------------Page (40) Break----------------
42
provisioning.
release(120)
using                            . This gives the server a couple of minutes to finish
Now that the server is created on Forge, we send the job back to the queue
forge_server_id
Forge API and updating                                               with the ID from the response.
haven't created the server yet—and create the server by contacting the
forge_server_id
Here, we check if a                                            is not assigned—which indicates we
}
    }
        ]);
                  'is_ready'      =>   true
            $this  ->server->update([
        }
                  return    $this  ->release(     60 );
            if  ( $this  ->server->stillProvisioning(              $this  ->server)) {
        }
                  return    $this  ->release(     120 );
            ]);
                        'forge_server_id'         => $response[       'id'  ]
                  $this  ->server->update([
            )->throw()->json();
                        '.../servers'      ,  $this  ->payload
            $response = Http::timeout(                   5)->post(
            if  (!   $this  ->server->forge_server_id) {
      {
      public    function     handle   ()
    }
            $this  ->payload = $payload;
            $this  ->server = $server;
      {
      public    function     __construct     (Server $server, $payload)
      private    $payload;
      private    $server;
{
class   ProvisionServer        implements      ShouldQueue
----------------Page (41) Break----------------
43
a specific number of times rather than setting a job expiration. So, if we
To ensure this doesn't happen, we're going to rely on attempting the job for
ignore the job for that time.
exactly after the delay period passes. It only means workers will
Warning:         Releasing the job with a delay doesn't mean the job will run
=> Job is now expired, so it              's marked as failed and never runs.
The second run happens            4 minutes from the first run:
=> release(     120 )
=> create the server
First run happens          3 minutes from dispatch:
=> Set retryUntil() to expire the job after                       5 minutes.
able to pick this job up in time. Here's how this might happen:
However, if our workers are busy with too many jobs, they might not be
retryUntil
We could use                               so the job keeps retrying for say 5 minutes.
server enough time to provision.
Our challenge here requires that we retry the job multiple times to give the
will mark it as failed.
exception was thrown or the job was released back to the queue, a worker
As we've learned by now, workers will try the job only once by default. If an
Managing Attempts
Finally, we mark the server as ready if Forge is done provisioning it.
the queue with a 60 seconds delay.
going to check if the server is still provisioning and release the job back to
When a worker picks that job up again—after two minutes or more—, it's
----------------Page (42) Break----------------
44
only allow it to fail with an exception for 3 times. Here's how we'll do it:
For that reason, we are going to allow the job to be released 20 times but
attention like a validation exception from Forge.
20 times is too much in this case, especially if the exception needs our
validation error sent from the server creation endpoint. Attempting the job
Exceptions could be thrown due to a temporary outage in the Forge API or a
handle()
thrown from inside the                                 method, the job will be retried 20 times.
20
number of attempts to                      . But this also means that if an exception was
releasing the job back to the queue several times and setting the maximum
We want the job to keep trying for at least 20 minutes, we do that by
Limiting Exceptions
}
      // ...
      public    $tries =      20 ;
{
class   ProvisionServer        implements      ShouldQueue
$tries
Let's go ahead and set                            to 20:
20 th run   (     20 :00 ): Job is marked         as  failed     if  it didn    't finish.
...
Third run  (      03 :00 ): release(     60 );
Second run (      02 :00 ): release(     60 );
First run  (      00 :00 ): release(     120 );
If the workers aren't busy, the execution times will be as follow:
attempt the job 20 times.
want to give the server at least 20 minutes to provision, we'll need to
----------------Page (43) Break----------------
45
failed_jobs
If we inspect the                                  database table after a failed job, we'll see the
}
    }
            $this  ->server->delete();
        ]);
                  'message'     =>   "Provisioning failed!"           ,
                  // ...
        Alert::create([
      {
      public    function     failed   (Exception $e)
      // ...
{
class   ProvisionServer        implements      ShouldQueue
the server creation has failed—and delete the server from our records:
failed()
 method, we are going to create an alert for the user—to know that
We shouldn't forget about cleaning up when the job fails. So, inside the
Handling Job Failure
be due to an exception being thrown.
Now the job will be attempted 20 times, 3 out of those 20 attempts could
attempts.
handle
exception was thrown from inside the                                        method on 3 different
$maxExceptions
Using                                 , we configured the workers to fail the job if an
}
      // ...
      public    $maxExceptions =          3;
      public    $tries =      20 ;
{
class   ProvisionServer        implements      ShouldQueue
----------------Page (44) Break----------------
46
failed_jobs
in the                          table.
handle()
the                    method, we'll be able to see the stack trace of that exception
On the other hand, if the failure was due to an exception being thrown from
the job has exhausted all 20 attempts.
If the exception says "Job has been attempted too many times", that means
understand what happened.
job record along with the full stack trace of the exception. This will help us
----------------Page (45) Break----------------
47
workers to give us more time:
default—will give every job 60 seconds to finish. We need to tell our
Our job may need several minutes to complete. However, workers—by
Handling Timeouts
provider's API, and finally send an email to notify each attendee.
We loop over the list of attendees, refund the tickets using our billing
}
    }
        });
            Mail::to($attendee)->send(...);
            $attendee->invoice->refund();
            $this  ->conference->attendees->each(               function    ($attendee)      {
      {
      public    function     handle   ()
    }
            $this  ->conference = $conference;
      {
      public    function     __construct     (Conference $conference)
      private    $conference;
{
class   CancelConference         implements      ShouldQueue
CancelConference
Let's take a look at how a                                                job may look:
of refunding hundreds of tickets.
conference in 2020 due to a pandemic. But here we are facing the challenge
It's quite unfortunate that conference organizers had to cancel every
Canceling a Conference
----------------Page (46) Break----------------
48
config/queue.php
 configuration file:
reserved
 state. This timeout is 90 seconds by default, and it's set inside the
To prevent this, Laravel sets a timeout for how long a job may remain in a
reserved
the job, it will remain                              forever and will never run.
However, if the worker process crashes while in the middle of processing
worker.
released, it's no longer marked as reserved and can be picked up again by a
the job from the queue or releases it back to be retried. When a job is
other worker picks that same job. Once it finishes running, it either removes
reserved
When a worker picks a job up from the queue, it marks it as                                                           so no
Preventing Job Duplication
the other jobs will be given 60 seconds.
CancelConference
Now, only the                                            job will be given 5 hours to finish while all
}
      public    $timeout =       18000  ;
{
class   CancelConference         implements      ShouldQueue
level instead:
desired for        every    job in our application. So let's set the timeout on the job
This worker will give every job 5 hours to report success. This might not be
php artisan queue:work --timeout=                18000
----------------Page (47) Break----------------
49
If that job takes 5 hours to finish, the worker processing it will be busy for 5
Making Sure We Have Enough Workers
closes.
the job timeouts to finish any housekeeping right before the 5-hour window
retry_after
Setting                            to 5 hours + 1 minute gives the worker a minute after
];
    ];
        ],
                  'retry_after'       =>   18060  ,
                  // // ...
                  // 'driver' => 'database',
            'database'      => [
      'connections'       => [
return    [
more      than any timeout we set on a worker level or a job level:
retry_after
To prevent this, we have to always make sure the value of                                                                is
This will lead to job duplication. Very bad outcome.
reserved
.
pick it up—while still running—after 90 seconds since it'll be no longer
Since we have the timeout for this job set to 5 hours, another worker may
];
    ];
        ],
                  'retry_after'       =>   90 ,
                  // ...
            'database'      => [
      'connections'       => [
return    [
----------------Page (48) Break----------------
50
retry_after
We had to configure                                       a bit earlier. This will apply to all jobs
Using a Separate Connection
queue is empty the worker won't remain idle.
cancelations              default                          cancellations
 and   the                 queues. That way, if the 
Notice:     We configured the worker to process jobs from the
                       --timeout=                18000
php artisan queue:work --queue=cancelations,                      default
Then we start 5 workers to process jobs from that queue:
CancelConference::dispatch($conference)->onQueue(                        'cancelations'       );
CancelConference                  cancelations
So let's dispatch our                                              job to the                                queue:
stuck at long-running jobs.
the main queue, we'll only have 50% of our workers with a chance to be
workers to that queue, and have another 5 workers processing jobs from
CancelConference                cancelations
If we dispatch our                                            job to a                              queue, assign 5
processing jobs from the main queue.
and assign just enough workers to it. All this while having other workers
To prevent this, we need to push these long-running jobs to a special queue
hour job up.
more workers, we could still get into a situation where all workers pick a 5-
sure we have enough workers to handle other jobs. However, while having
When we have long-running jobs in place, it's always a good idea to make
hours and won't be able to process any other jobs during that time.
----------------Page (49) Break----------------
51
We can also configure the connection from within the job class:
);
      'database-cancelations'
CancelConference::dispatch($conference)->onConnection(
database-cancellations
dispatch it to the                                                      connection:
cancelations
Instead of dispatching our job to a                                                queue, we're going to
];
    ];
        ],
                  'retry_after'       =>   18060  ,
                  // // ...
                  // 'driver' => 'database',
            'database-cancelations'            => [
        ],
                  'retry_after'       =>   90 ,
                  // // ...
                  // 'driver' => 'database',
            'database'      => [
      'connections'       => [
return    [
config/queue.php
connection in our                                              file:
cancelations
 queue. To do that, we'll need to create a completely separate
retry_after
For that reason, we need to set                                             to 18060 seconds for just our
hours.
in the middle of processing                   any   job, other workers will              not   pick it up for 5
database
dispatched to our                              queue connection. If a worker crashes while it's
----------------Page (50) Break----------------
52
pick up a refunding job for conference B on the next loop.
conference; a worker may pick up a refunding job for conference A and then
First, workers won't get stuck for 5 hours processing refunds for a single
shorter jobs? Doing so has multiple benefits:
Instead of dispatching one long-running job, what if we dispatch multiple
invoices that were already refunded.
we will have to start the iteration again and make sure we skip refunding
Moreover, if an exception was thrown at any point and the job was retried,
up any other job since it can only process one job at a time.
them an email one by one. While doing so, the worker won't be able to pick
Our job may run for as long as 5 hours to refund all the attendees and send
Dispatching Multiple Jobs Instead of One
worker will remain idle.
process jobs on that connection. If the connection has no jobs, the
database-cancelations
workers connected to the                                                             connection will only
Warning:         Workers cannot switch between connections. Those
php artisan queue:work database-cancelations
new connection instead of the default one:
Finally, here's how we will configure our workers to consume jobs from our
}
      public    $connection =        'database-cancelations'           ;
{
class   CancelConference         implements      ShouldQueue
----------------Page (51) Break----------------
53
workers processing jobs from the default queue.
cancelations
have 5 workers processing jobs from the                                                      queue and another 5
Now we can go back to using a single connection with multiple queues and
}
    }
        Mail::to(        $this  ->attendee)->send(...);
            $this  ->attendee->invoice->refund();
      {
      public    function     handle   ()
    }
            $this  ->attendee = $attendee;
      {
      public    function     __construct     (Attendee $attendee)
      private    $attendee;
      public    $timeout =       60 ;
      public    $tries =      3;
{
class   RefundAttendee        implements      ShouldQueue
Here's how the job will look like:
jobs.
RefundAttendee
we're going to iterate over attendees and dispatch several 
CancelConference
Instead of dispatching a single                                                     job from our controller,
});
    RefundAttendee::dispatch($attendee);
$this  ->conference->attendees->each(               function    ($attendee)      {
Let's see how we can do that:
about skipping attendees who were refunded already.
Second, if one refund fails, we can retry its job separately without worrying
----------------Page (52) Break----------------
54
php artisan queue:work --queue=               default   ,cancelations
php artisan queue:work --queue=cancelations,                      default
----------------Page (53) Break----------------
55
RefundAttendee
Let's see how we can make our                                                     job idempotent:
job instance running multiple times. A fancy name for this is                                        Idempotence          .
It's always a good practice to avoid any negative side effects from the same
why risk it?
Ideally, our billing provider will take care of preventing a double refund, but
means we may retry the part where we refund the invoice multiple times.
We have configured the job to allow 3 attempts in case of failure, which
}
    }
        Mail::to(        $this  ->attendee)->send(...);
            $this  ->attendee->invoice->refund();
      {
      public    function     handle   ()
    }
            $this  ->attendee = $attendee;
      {
      public    function     __construct     (Attendee $attendee)
      private    $attendee;
      public    $timeout =       60 ;
      public    $tries =      3;
{
class   RefundAttendee        implements      ShouldQueue
refunds the invoice and sends an email:
RefundAttendee
The                                 job from the previous challenge does two things;
Preventing a Double Refund
----------------Page (54) Break----------------
56
to check if the invoice was refunded by contacting the billing provider:
refunded
So, instead of storing the                                state in our database, it's more reliable
know—for sure—if the invoice was refunded.
In this situation, our billing provider is the source of truth. Only they
refunded               false
 will still be              .
refunded
and marking it as                             in the database. When the job is retried,
The same will happen if a failure occurred between refunding the invoice
refunded
error and the invoice will never be marked as                                               .
a response wasn't sent back due to a networking issue, our request will
request to the billing provider to issue a refund. If the refund was issued but
refund
When we call                       on an invoice, our code is going to send an HTTP
Double Checking
refunding the invoice multiple times.
That way if the job was retried, it will not have the negative side-effect of
refunded
refunded. And after refunding, we mark it as                                               in our database.
Before refunding the invoice, we're going to check if it was already
}
    Mail::to(      $this  ->attendee)->send(...);
    }
        ]);
                  'refunded'      =>   true
            $this  ->attendee->invoice->update([
            $this  ->attendee->invoice->refund();
      if  (!   $this  ->attendee->invoice->refunded) {
{
public    function     handle   ()
----------------Page (55) Break----------------
57
Worker 1 & 2: Call refund() to refund the invoice.
Worker 1 & 2: Check wasRefunded() and both get a `                         false  `.
Worker 1 & 2: Pick up RefundAttendee                   jobs   for  invoice     #10.
sending multiple refund requests to the billing provider:
If two workers pick those 2 jobs up                        at the same time            , you could end up
the same invoice, but you accidentally could.
RefundAttendee
You wouldn't willingly dispatch the                                                     job multiple times for
Triple Checking with Atomic Locks
billing provider's end. Which is a more reliable source of information.
wasRefunded()
When we call                                    , we check if that invoice was refunded on the
return    $response[     'invoice'    ][ 'status'    ] ==   'refunded'     ;
            ->json();
            ->throw()
$response = HTTP::timeout(             5)->get(   '../invoice/'      .$id)
wasRefunded()
Here's what the                                       method may look:
implementation of sending the HTTP requests to the billing provider.
wasRefunded()          refund()
In our example code,                                          and                    hide the actual
}
    Mail::to(      $this  ->attendee)->send(...);
    }
            $this  ->attendee->invoice->refund();
      if  (!   $this  ->attendee->invoice->wasRefunded()) {
{
public    function     handle   ()
----------------Page (56) Break----------------
58
To prevent this, we need to set an expiration for the lock and ensure future
one.
the job, the lock will still be there and we won't be able to acquire a new
even if it never actually did the refund. That's because in future retries of
RefundAttendee 
releasing it, the                                       job is going to be considered successful
If the worker crashes somewhere after acquiring the lock and before
Managing Retries with Locks
if an exception was thrown.
Notice:     This lock will be automatically released after the mail is sent or
the duplicate job, the job will just perform nothing and return.
In case another worker has already acquired this lock, because it's running
the refund.
refund.{id}
 cache key. Only if a lock was acquired, we will attempt to issue
In this example, before performing any work, we try to acquire a lock on the
}
        });
            Mail::to(          $this  ->attendee)->send(...);
            }
                $invoice->refund();
                  if  (! $invoice->wasRefunded()) {
        ->get(       function     ()  use  ($invoice)      {
    Cache::lock(        'refund.'    $invoice->id)
    $invoice =        $this  ->attendee->invoice;
{
public    function     handle   ()
To prevent this from happening, you can utilize                                 atomic locks         :
----------------Page (57) Break----------------
59
If the job fails, it'll be retried after 11 seconds. With the lock expiring after
public    $backoff =       11 ;
To avoid this, we're going to configure a proper backoff on the job:
completes the task.
seconds, the job may retry and find the lock still in place and thus never
The lock will automatically expire after 10 seconds, but during those 10
what if releasing the lock failed?
If an exception was thrown, the lock will be released automatically. But
Configuring Backoffs
retry_after           config/queue.php                   90
 in our                                     file is set to          .
Notice:     The job will be retried after 90 seconds because the default
are now worry-free as we know retries will be able to acquire a new lock.
Given that if the worker crashes, the job will be retried after 90 seconds, we
telling Laravel to automatically expire the lock after 10 seconds.
Cache::lock()
By providing a second argument to the                                                        method, we are
}
            );
                ...
            ->get(
    Cache::lock(        'refund.'    $invoice->id,        10 )
    $invoice =        $this  ->attendee->invoice;
{
public    function     handle   ()
retries of the job happen after the lock expires:
----------------Page (58) Break----------------
60
worker crashes, the job will be retried after 90 seconds.
Notice:     If the job fails, it'll be retried after 11 seconds. But if the
perform the task.
only 10 seconds, the retry will find the lock available and will be able to
----------------Page (59) Break----------------
61
insert
 query.
batch()
Using                    instructs the bus to collect and store all the jobs in a single
Bus::batch($jobs)->dispatch();
        });
                  return    new  RefundAttendee($attendee)
        ->map(       function    ($attendee)      {
$jobs =     $this  ->conference->attendees
use  App \Jobs  \RefundAttendee       ;
use  Illuminate     \Support   \Facades   \Bus ;
jobs, we may dispatch a batch:
To ensure that we only execute a single store command that contains all our
Dispatching a Batch
trips to our queue store.
dispatch()
Calling                          multiple times means we're performing multiple round-
executing multiple Redis commands as well.
job in our database queue driver. And if we're using Redis, it means we're
dispatch()                        insert
Each time we call                                 , we're executing an                          query to store the
});
    RefundAttendee::dispatch($attendee);
$this  ->conference->attendees->each(               function    ($attendee)      {
shorter jobs instead of a long-running job:
In a previous challenge we learned why it's a good idea to dispatch multiple
Batch Refunding Invoices
----------------Page (60) Break----------------
62
run the migration:
job_batches
This will create the migration for the                                             database table. Now let's
php artisan queue:batches-table
the following command:
doesn't exist by default. So, before you can use batches, you need to run
Also, Laravel stores the batch information in a database table. This table
batch.
This trait contains several methods to allow the job to interact with the
}
      use  SerializesModels        ;
      use  Queueable    ;
      use  InteractsWithQueue         ;
      use  Dispatchable      ;
      use  Batchable    ;
{
class   RefundAttendee        implements      ShouldQueue
use  Illuminate     \Bus \Batchable    ;
// ...
Batchable
To be able to batch dispatch a job, you need to add the                                                         trait to it:
Preparing for Batching
dispatching jobs one-by-one.
database and Redis drivers only. Batching works in other drivers by
Notice:     Dispatching using a single command is supported in the
----------------Page (61) Break----------------
63
we'll add that check:
handle()                  RefundAttendee
any job code. So inside the                                   method of our                                        job,
For that reason, we need to check if the batch is still active before running
not prevent any jobs that are still in the queue from running.
cancel()                         canceled
Calling                      will mark the batch as                                in the database, but it will
$batch->cancel();
);
    $conference->refunds_batch
$batch = Bus::findBatch(
refunding process at any time.
Batch
Using a reference to the                          , we can allow the user to cancel the
]);
      'refunds_batch'        => $batch->id
$this  ->conference->update([
$batch = Bus::batch($jobs)->dispatch();
store it in the conference model for future reference:
Illuminate\Bus\Batch
. We can extract the batch ID from this instance and
Bus::batch(...)->dispatch()
Calling                                                           returns an instance of
Canceling a Batch
php artisan migrate
----------------Page (62) Break----------------
64
allowFailures()
 method:
To force the batch to continue even if some of the jobs fail, we may use the
but not in this one.
canceled and will not perform the refund. This can be useful in some cases
job for attendee #300 fails, the rest of the jobs will find the batch marked as
any of the jobs fail. That means if we're refunding 1000 attendees and the
With the default configurations, a batch will get canceled automatically if
Handling Batch Jobs Failures
was canceled.
will be able to know which attendees were refunded before the batch
refunded           true
Notice:     By setting a                         field to             in the attendee model, we
remove it from the queue.
job will just return and the worker will consider this job as successful and
Now when a worker processes a job that belongs to a canceled batch, the
}
    ]);
            'refunded'      =>   true
      $this  ->attendee->update([
      // Actual refunding code here ...
    }
            return   ;
      if  ( $this  ->batch()->canceled()) {
{
public    function     handle   ()
----------------Page (63) Break----------------
65
php artisan queue:retry-batch {batch_id}
And you can retry all failed jobs of a given batch:
php artisan queue:retry {job_id}
You can retry any of the failed jobs:
job_batches
 database table.
failure. In addition to this, it will also store the ids of the failed jobs in the
Now Laravel is going to keep the batch going without canceling it in case of
        ->dispatch();
        ->allowFailures()
$batch = Bus::batch($jobs)
----------------Page (64) Break----------------
66
the organizer after all attendees were refunded:
Since the refunding process can take a while, it would be nice if we inform
Notifying the Organizer on Success
];
      'is_cancelled'        => $batch->canceled()
      'has_failures'        => $batch->hasFailures(),
      'remaining_refunds'          => $batch->pendingJobs,
      'progress'      => $batch->progress().           '%' ,
return    [
);
    $conference->refunds_batch
$batch = Bus::findBatch(
information about the progress of the refund process:
Using a reference to the batch, we can show the conference organizer
Laravel sits there and monitors everything.
RefundAttendee
Even though each of these                                                 jobs is processed separately,
monitor the progress of the refund process.
action. In our refunding challenge, however, it's very important that we
In many situations you can assume that dispatching jobs is a fire-and-forget
Monitoring the Refunding Process
----------------Page (65) Break----------------
67
normally even if a single job fails. But it's a nice experience to notify the
allowFailures()
Since we use                                        here, the batch jobs will continue processing
failure.
then()         catch()
Similar to                 , using                   allows us to execute a callback on the first
    ->dispatch();
    })
        );
                  'We failed to refund some of the attendees!'
        Mail::to($conference->organizer)->send(
        );
                  'refunds_batch'       ,  '=' , $batch->id
        $conference = Conference::firstWhere(
    ->catch(      function     ($batch, $e)       {
    ->then(...)
    ->allowFailures()
Bus::batch($jobs)
Notifying the Organizer on Failure
to send an email to the organizer with a success message.
then()
callback you provide to the                                method. In this case, our callback is going
If all the jobs in the batch finish successfully, Laravel is going to execute any
    ->dispatch();
    })
        );
                  'All attendees were refunded successfully!'
        Mail::to($conference->organizer)->send(
        );
                  'refunds_batch'       ,  '=' , $batch->id
        $conference = Conference::firstWhere(
    ->then(     function     ($batch)     {
    ->allowFailures()
Bus::batch($jobs)
----------------Page (66) Break----------------
68
while others might have failed.
batch jobs are done. Some of these jobs might have completed successfully
finally()
Callbacks registered using the                                      method will be called after all the
    ->dispatch();
    })
        );
                  'Refunding attendees completed!'
        Mail::to($conference->organizer)->send(
        );
                  'refunds_batch'       ,  '=' , $batch->id
        $conference = Conference::firstWhere(
    ->finally(       function     ($batch)     {
    ->catch(...)
    ->then(...)
    ->allowFailures()
Bus::batch($jobs)
Notifying the Organizer on Completion
organizer right away that a refund has failed.
----------------Page (67) Break----------------
69
SendTicketInformation
While no                                                 job is going to be sent in that case, we still
will throw an exception and the user will receive an error.
BillingProvider::invoice()
In case we fail to charge the user, the                                                                            method
Handling Failed Payments
SendTicketInformation
dispatch a                                                 job.
customer_reference
model ID as a                                               to our billing provider, and finally
Attendee
Here we create an                               model using the user information, pass the
}
    SendTicketInformation::dispatch($attendee);
    ]);
            // ...
            'card_token'       => request(      'card_token'      ),
            'customer_reference'           => $reference,
    $invoice = BillingProvider::invoice([
    ]);
            // ...
            'reference'      => $reference = Str::uuid()
            'name'    => request(      'name'   ),
            'conference_id'        => $conference->id
    $attendee = Attendee::create([
{
public    function     store  (Conference $conference)
Let's see how that may look:
Now we need to write the controller action for selling conference tickets.
conferences and meeting interesting people.
The pandemic is over! Everyone is looking forward to the joy of attending
Selling Conference Tickets
----------------Page (68) Break----------------
70
The reason why this happened is that the job was dispatched and a worker
ModelNotFoundException
 exception.
SendTicketInformation                    failed_jobs
 job in the                             table with a
If you run this code now, you may find several instances of the
Workers Are Very Fast
present.
whole transaction will be reverted and the attendee record will not be
Now if an exception is thrown anywhere inside the transaction callback, the
}
    });
        SendTicketInformation::dispatch($attendee);
        ]);
                  // ...
                  'card_token'       => request(      'card_token'      ),
                  'customer_reference'           => $reference,
        $invoice = BillingProvider::invoice([
        ]);
                  // ...
                  'reference'      => $reference = Str::uuid()
                  'name'    => request(      'name'   ),
                  'conference_id'        => $conference->id,
        $attendee = Attendee::create([
    DB::transaction(          function    ()  use  ($conference)       {
{
public    function     store  (Conference $conference)
using database transactions:
delete the attendee record. However, a better looking alternative would be
To fix this, we could catch the exception coming from the billing service and
attendee!
have the attendee stored to our database. The user is now registered as an
----------------Page (69) Break----------------
71
guarantee the transaction is committed:
Another option is to dispatch the job with a delay that's long enough to
Now the job will be dispatched after the transaction is committed.
SendTicketInformation::dispatch($attendee);
});
      // ...
    ]);
            // ...
    $attendee = Attendee::create([
DB::transaction(        function    ()  use  (&$attendee, $conference)             {
$attendee =       null  ;
job dispatching part outside the transaction:
To prevent that race condition, we have two options; first, we can move the
transaction is committed.
The job will only be added to the "jobs" database table                                      after   the
will be within the database transaction and you won't face that issue.
Notice:     If you're using the database queue driver, the dispatching part
because it wasn't persisted yet. This situation is called a "Race Condition".
tries to find that attendee in the database, it won't be able to find it
The worker runs in a different PHP process, so when it picks the job up and
picked it up       before      the transaction was committed.
----------------Page (70) Break----------------
72
be persisted in the database.
the transaction enough time to be committed and the attendee record to
Now the job will not be picked up by workers before 5 seconds. This gives
});
    SendTicketInformation::dispatch($attendee)->delay(                           5);
      // ...
    ]);
            // ...
    $attendee = Attendee::create([
DB::transaction(        function    ()  use  ($conference)       {
----------------Page (71) Break----------------
73
number of current visitors.
When this job runs, the site owner will receive an SMS message with the
}
    }
        );
            Current visitors: {$this->site->current_visitors}"
                  "Spike detected on {$this->site->name}!
                  $this  ->site->owner,
        SMS::send(
      {
      public    function     handle   ()
      // ...
{
class   SendSpikeDetectionNotification                implements      ShouldQueue
Here's how the job class may look:
current site visitors crosses a certain threshold.
It iterates over all the existing sites and dispatches a job if the number of
This code could be running within a CRON task that executes every minute.
}
    }
        SendSpikeDetectionNotification::dispatch($site);
      if  ($site->current_visitors >= $site->threshold) {
{
foreach    (Site::all()        as  $site)
traffic on any of their sites. The code may look like this:
The challenge we're facing now is notifying users when there's a spike in
such a spike happens to ensure we have enough resources.
While having a spike in traffic sounds good. It's important to be alert when
Spike Detection
----------------Page (72) Break----------------
74
ModelIdentifier              App\Site
 not an                      instance.
site
the serialized version, the                          class property holds an instance of
SendSpikeDetectionNotification
 instance. I know it's hard to locate but in
data.command
The                             attribute holds a serialized version of the
}
   }
e\";a:0:{}s:7:\"chained\";a:0:{}}"
ainConnection\";N;s:10:\"chainQueue\";N;s:5:\"delay\";N;s:10:\"middlewar
\"mysql\";}s:3:\"job\";N;s:10:\"connection\";N;s:5:\"queue\";N;s:15:\"ch
\\Site\";s:2:\"id\";i:1;s:9:\"relations\";a:0:{}s:10:\"connection\";s:5:
inate\\Contracts\\Database\\ModelIdentifier\":4:{s:5:\"class\";s:8:\"App
\u0000App\\Jobs\\SendSpikeDetectionNotification\u0000site\";O:45:\"Illum
"command"    :"O:16:\"App\\Jobs\\SendSpikeDetectionNotification\":9:{s:22:\"
         "commandName"      :"App\\Jobs\\SendSpikeDetectionNotification"                     ,
    "data"   :{
    // ...
    "uuid"   :"765434b3-8251-469f-8d9b-199c89407346"                   ,
{
payload in the queue storage will look like this:
SendSpikeDetectionNotification
stored. When our                                                                         job is dispatched, the
As we explained earlier, Laravel converts each job to string form so it can be
Model Serialization
and notifying too early.
This is quite confusing and our users may think our alert system is buggy
Spike detected on yoursite.com! Current visitors: 70,000
an SMS that says:
If the user has the threshold set to 100,000, for example, our job may send
current_visitors
that time, the value of                                                may have changed.
right away. If the queue is busy, the job may get picked up after a delay. By
While the logic is valid, there is no guarantee workers will pick this job up
----------------Page (73) Break----------------
75
ModelIdentifier
 and the site's current visitors at the time the spike was
With this change, the payload of the job will contain an instance of
}
    }
        );
            $site, $site->current_visitors
        SendSpikeDetectionNotification::dispatch(
      if  ($site->current_visitors >= $site->threshold) {
{
foreach    (Site::all()        as  $site)
job:
current_visitors
challenge, let's pass the value of                                                    while dispatching the
facing any negative side-effects due to a change in state. To apply this in our
We must keep our jobs self-contained; it needs to be able to run without
the time the job was dispatched.
worker picks the job up. The state of that model may have changed since
understand that a fresh instance of the model will be fetched when the
Now that we know how model serialization works in queued jobs, we
Making the Job Self-Contained
Model in the constructor.
recommended that you keep that trait if your job accepts an Eloquent
to every Job class generated in your Laravel application. It's highly
SerializesModels
This magic is done inside the                                                    trait that's added by default
serialize and un-serialize the model object.
the job payload and prevent issues that may arise from attempting to
Laravel does that for several reasons. Most importantly to reduce the size of
when it picks the job up.
The worker uses this information to retrieve the model from the database
ModelIdentifier
A                                 is a simple instance that holds information on the model.
----------------Page (74) Break----------------
76
about their site when the spike was detected.
When users receive the alert, they're going to get accurate information
current_visitors
property instead of the                                                 model attribute.
visitors
Now when we send the SMS message, we're going to use the                                                                class
}
    );
        Current visitors: {$this->visitors}"
            "Spike detected on {$this->site->name}!
            $this  ->site->owner,
    SMS::send(
{
public    function     handle   ()
handle()
And here's the                           method:
}
    }
            $this  ->visitors = $visitors;
            $this  ->site = $site;
      {
      public    function     __construct     (Conference $site, $visitors)
      private    $visitors;
      private    $site;
{
class   SendSpikeDetectionNotification                implements      ShouldQueue
Our job class will now look like this:
detected.
----------------Page (75) Break----------------
77
local currency, add taxes, create an invoice, and email it to the user:
GenerateInvoice
Inside the                                     job, we calculate the usage, convert it to the
}
    GenerateInvoice::dispatch($user, $month);
foreach    (User::all()        as  $user) {
local currency. Here's what the code in the scheduled command looks like:
The payment is calculated in USD, and every user gets invoiced with their
and the payment amount due.
every user with an invoice showing their usage throughout the month
At the beginning of each month, the application sends an email to
Here's part of a challenge I've seen in a StackOverflow question:
Sending Monthly Invoices
----------------Page (76) Break----------------
78
}
    }
            return    static   ::$rates[$currency];
        }
            );
                        'USD'  , $currency
                  static   ::$rates[$currency] = ExchangeRateApi::get(
            if  (! isset  (static   ::$rates[$currency])) {
      {
      public    static    function     exchangeRateFor       ($currency)
      public    static    $rates = [];
class   Currency    {
request each time we want to convert to the same currency:
rate and stores it in a static variable. This makes us avoid sending that
The currency converter sends an API request to find the current exchange
}
    );
        {$total}{$this->user->currency}"
    Mail::to(      $this  ->user)->send(       "Your usage last month was
    $total = $amountInLocalCurrency + $taxInLocalCurrency;
    );
            $this  ->user->currency
Currency::exchangeRateFor(
    $taxInLocalCurrency = ($amount *                   14  /  100 ) *
    );
            $this  ->user->currency
    $amountInLocalCurrency = $amount * Currency::exchangeRateFor(
    $amount = UsageMeter::calculate(                  $this  ->user,     $this  ->month);
      // Amount due in USD
{
public    function     handle   ()
----------------Page (77) Break----------------
79
request.
ExchangeRateApi
send a request to the                                              once during the lifetime of only that
If the currency converter was used during serving an HTTP request, it will
instance.
each request is served using a dedicated process that boots up a dedicated
This is different from when the application is serving an HTTP request where
same application instance and the same shared memory.
and stored in memory. All jobs processed by this worker will be using that
When you start a worker process, a single application instance is booted up
ExchangeRateApi
converter didn't use the                                              service to get the fresh data.
Currency::exchangeRateFor()
 was called on the following month, the
Currency::$rates
the                                    static property had the old rates stored. So, when
exchange rate from the previous month was used. And the reason is that
Even though a brand new set of jobs is dispatched each month, the same
exchange rate used in the calculations is wrong.
following month, users will start reporting the numbers are wrong. The
GenerateInvoice
The                                   job will work perfectly, for the first month. On the
Using the Same State
$rates
stored inside the                         property instead.
ExchangeRateApi
converter will         not   use the                                   service again. It'll use the rate
Currency::exchangeRateFor()
Next time we call                                                                   to convert the tax, the
$rates
exchange rate and store it in the                                   static property.
ExchangeRateApi
will use the                                     service to get the USD-to-local-currency
Currency::exchangeRateFor('CAD')
When we call                                                                         , the currency converter
Notice:     This technique is called "Memoization".
----------------Page (78) Break----------------
80
}
      // ...
    $taxInLocalCurrency = ($amount *                   14  /  100 ) *   $this  ->exchangeRate;
    $amountInLocalCurrency = $amount *                    $this  ->exchangeRate;
      // ...
{
public    function     handle   ()
that exchange rate passed to the constructor:
handle()                  GenerateInvoice
Inside the                       method of the                                         job, we're going to use
task. Each time the task runs, a fresh state is created for it.
Notice:     Dispatching the jobs is happening inside a scheduled CRON
}
    );
        $user, $month, $exchangeRate
    GenerateInvoice::dispatch(
    );
        $user->currency
    $exchangeRate = Currency::exchangeRateFor(
foreach    (User::all()        as  $user) {
then pass it to each job:
So, while dispatching the jobs, we're going to get a fresh exchange rate and
each job has everything it needs to run.
It's always a good practice to ensure queued jobs are self-contained; that
Making Our Job Self-Contained
----------------Page (79) Break----------------
81
That child job will have a fresh application instance and a fresh state.
process for each job in your queue.
between this process and the worker process is that it will start a new child
This command starts a long-living process on your server, the difference
php artisan queue:listen --timeout=                 60  --backoff=     30 ,60  --tries=    2
queue:listen
 command instead:
However, if you need to have a fresh instance each time, you can use the
overhead.
process once allows your application to run more jobs faster and with less
bindings—consumes valuable resources as well as time. Creating the
application—with all service providers, packages, and container
Creating a new process on our machine and booting up the Laravel
gives us better performance.
fresh application instance, queues run in a single process. Why? Because it
While every HTTP request and every console command is handled using a
A Fresh State for Each Job
dispatched—each month—and used when the jobs are being processed.
Now the most recent exchange rate will be fetched while the jobs are being
----------------Page (80) Break----------------
82
If we know requests will keep failing, there's no point in sending them and
send requests again before 10:11:00.
fail. For example, if we sent all 30 requests at 10:10:45, we won't be able to
When we hit the limit, any requests sent before the limit reset point will
Not Sending Requests That We Know Will Fail
configured the job to be retried 10 times.
the job back to the queue to be retried again after 30 seconds. We also
429 Too Many Requests
If we hit a rate limit response                                                            , we're going to release
}
      // ...
    }
            return    $this  ->release(     30 );
      if  ($response->failed() && $response->status() ==                         429 ) {
        ->get(       'https://...'      );
        ->withToken(          '...'  )
        ->timeout(         10 )
    $response = Http::acceptJson()
{
public    function     handle   ()
public    $tries =      10 ;
Here's how the job may look:
minute:
job that sends an HTTP request to an API that only allows 30 requests per
some rate limiting strategies are applied. Let's see how we may deal with a
If your application communicates with 3rd party APIs, there's a big chance
Dealing With API Rate Limits
----------------Page (81) Break----------------
83
releasing job:
Retry-After
We're also going to use the value from                                                 as a delay when
now()->addSeconds($secondsRemaining)->timestamp
going to be allowed again:
The value stored in the cache key will be the timestamp when requests are
Retry-After
from the                             header.
api-limit
Here we set an                              cache key with an expiration based on the value
}
    );
        $secondsRemaining
      return    $this  ->release(
    );
        $secondsRemaining
        now()->addSeconds($secondsRemaining)->timestamp,
            'api-limit'     ,
    Cache::put(
    $secondsRemaining = $response->header(                     'Retry-After'      );
if  ($response->failed() && $response->status() ==                         429 ) {
requests again:
header is sent with the number of seconds to wait before we can send
Retry-After
Typically when an API responds with a 429 response code, a 
key hasn't expired yet.
key in the cache when we hit the limit, and release the job right away if the
delaying processing other jobs in the queue. Instead, we're going to set a
----------------Page (82) Break----------------
84
Here's the whole thing:
allowed.
$timestamp - time()
 will give us the seconds remaining until requests are
}
      // ...
    }
        );
            $timestamp - time()
            return    $this  ->release(
      if  ($timestamp = Cache::get(             'api-limit'     )) {
{
public    function     handle   ()
cache key hasn't expired yet:
handle()
 method of our job and release the job back to the queue if the
Now we're going to check for that cache key at the beginning of the
headers—it might be a good idea to validate that input before using it.
Warning:         When dealing with input from external services—including
again.
That way the job is going to be available as soon as requests are allowed
);
    $secondsRemaining
return    $this  ->release(
----------------Page (83) Break----------------
85
expiration configuration instead of setting a static tries limit.
Since the request may be throttled multiple times, it's better to use the job
Replacing the Tries Limit with Expiration
other 4xx and 5xx errors as well.
request error. In the actual implementation, you'll need to handle
Notice:     In this part of the challenge we're only handling the 429
}
      // ...
    }
        );
            $secondsRemaining
            return    $this  ->release(
        );
            $secondsRemaining
            now()->addSeconds($secondsRemaining)->timestamp,
                  'api-limit'     ,
        Cache::put(
        $secondsRemaining = $response->header(                       'Retry-After'      );
      if  ($response->failed() && $response->status() ==                         429 ) {
        ->get(       'https://...'      );
        ->withToken(          '...'  )
        ->timeout(         10 )
    $response = Http::acceptJson()
    }
        );
            $timestamp - time()
            return    $this  ->release(
      if  ($timestamp = Cache::get(             'api-limit'     )) {
{
public    function     handle   ()
----------------Page (84) Break----------------
86
attempts failed due to an exception or a timeout.
Now the job will be attempted for 12 hours, but will fail immediately if 3
public    $maxExceptions =          3;
public    $tries =       ;
0
limit for the maximum exceptions allowed:
want it to keep retrying for 12 hours. For that reason, we're going to set a
In case an unhandled exception was thrown from inside the job, we don't
Limiting Exceptions
the 12-hour period passes.
Now if the job was throttled by the limiter multiple times, it will not fail until
}
      return    now()->addHours(        12 );
{
public    function     retryUntil     ()
// ...
public    $tries =       ;
0
----------------Page (85) Break----------------
87
Laravel ships with several                built-in rate limiting helpers                 that we can use in
customer shall be delayed until 1 of the 5 slots is freed.
at the same time. Any more report generation requests from the same
We want to only allow 5 jobs belonging to a single customer to be running
Funnelling Jobs
Report
stored in the                      model.
Report generation takes a few minutes to complete and the results are
}
    ]);
            'results'     => $results
            'status'     =>   'done'   ,
      $this  ->report->update([
    );
            $this  ->report
    $results = ReportGenerator::generate(
{
public    function     handle   ()
Here's how the job looks like:
the same time.
demand reports. Each customer can only have 5 reports generating at
A business intelligence company allowing customers to generate on-
Here's a challenge I received by email from a community member.
Limiting Job Concurrency
----------------Page (86) Break----------------
88
database.php
connection in your                                      configuration file.
Notice:     To use the rate limiters, you need to configure a Redis
released back to the queue to be retried after 10 seconds.
wasn't possible, the second closure will be executed and the job will be
then()
execute the first closure passed to the                                       method. If acquiring a lock
If we were able to acquire a lock on one of the 5 slots, the limiter will
per customer.
customer_id
Notice:     We've used the                                    as the lock key to apply the limit
to only 5 concurrent executions.
Redis::funnel()
Using                                   , we've limited the execution of the report generation
}
    });
            return    $this  ->release(     10 );
    },    function     ()  {
        ]);
                  'results'     => $results
                  'status'     =>   'done'   ,
            $this  ->report->update([
        );
                  $this  ->report
        $results = ReportGenerator::generate(
    ->then(     function     ()  {
    ->limit(      5)
    Redis::funnel(         $this  ->report->customer_id)
{
public    function     handle   ()
limiter:
our applications. In our challenge, we're going to use the concurrency
----------------Page (87) Break----------------
89
Now each slot will be freed once a report generation is completed, or if 5
    ->then(...)
    ->limit(...)
    ->block(...)
    ->releaseAfter(         5 *  60 )
Redis::funnel(       $this  ->report->customer_id)
Let's configure the timeout to be 5 minutes instead:
want to allow that.
another job may start, causing 6 concurrent jobs to be running. We don't
report generation is taking more than 60 seconds, a slot will be freed and
By default, the limiter will force evacuate a slot after 60 seconds. If our
Setting a Timeout for a Slot
seconds.
block(5)
 will instruct the limiter to keep trying to acquire a lock for 5
    ->then(...)
    ->limit(...)
    ->block(      5)
Redis::funnel(       $this  ->report->customer_id)
block
job. You can control the wait time by using the                                           method:
By default, the limiter will wait 3 seconds before it gives up and releases the
Waiting a Few Seconds
order to be be able to use the rate limiters.
redis
Notice:     Your queue connection doesn't have to use the                                             driver in
----------------Page (88) Break----------------
90
due to an exception being thrown or the job timing out.
Now the job will be attempted 10 times, 2 out of those attempts could be
public    $maxExceptions =          2;
public    $tries =      10 ;
only 2:
keep retrying 10 times. So, we're going to limit the allowed exceptions to
ReportGenerator
However, if                                        is throwing an exception, we don't want to
public    $tries =      10 ;
$tries
limit the number of attempts by setting                                         on the job class:
Since jobs can be released back to the queue several times, we'll need to
Managing Tries
minutes have passed.
----------------Page (89) Break----------------
91
Redis::throttle()
called                                     :
Redis::funnel()
Instead of using                                        , we're going to use another built-in limiter
}
    });
            return    $this  ->release(     10 );
    },    function     ()  {
        ]);
                  'results'     => $results
                  'status'     =>   'done'   ,
            $this  ->report->update([
        );
                  $this  ->report
        $results = ReportGenerator::generate(
    ->then(     function     ()  {
    ->limit(      5)
    Redis::funnel(         $this  ->report->customer_id)
{
public    function     handle   ()
handle()
Here's the                        method from the previous challenge:
generating reports to only 5 reports per hour.
generation job to 5. In this example, we'll explore how we can limit
In the previous challenge, we had to limit the concurrency of a report
Limiting Job Rate
----------------Page (90) Break----------------
92
11:30:30.
example, if the first report was initiated at 10:30:30, the limiter will reset at
The hour starts counting from the time the first slot was occupied. For
minutes.
all slots were occupied, we're going to release the job to be retried after 10
In the example above, we're allowing 5 reports to be generated per hour. If
}
    });
            return    $this  ->release(     60  *  10 );
    },    function     ()  {
        ]);
                  'results'     => $results
                  'status'     =>   'done'   ,
            $this  ->report->update([
        );
                  $this  ->report
        $results = ReportGenerator::generate(
    ->then(     function     ()  {
    ->every(      60  *  60 )
    ->allow(      5)
    Redis::throttle(          $this  ->report->customer_id)
{
public    function     handle   ()
----------------Page (91) Break----------------
93
requests to it for a while and give it some time to recover.
service is failing multiple consecutive times, we're going to stop sending
a way to prevent failure from constantly recurring. Once we notice a certain
What we want to implement here is called "The Circuit Breaker" pattern. It's
Implementing a Circuit Breaker
}
      // Use the response to run the business logic.
    }
            return    $this  ->release(     600 );
      if  ($response->serverError()) {
        ->get(       '...'  );
        ->timeout(         10 )
    $response = Http::acceptJson()
{
public    function     handle   ()
Here's how our job may look:
service—to be processed.
give a chance to other jobs in the queue—that don't communicate with this
been down for a while. This will save us some valuable resources and also
Typically we want to stop sending requests to the service if we know it has
that service is down.
In this challenge, we're trying to minimize the impact on our system when
to a couple of hours before the service goes back up.
requests to their API respond with a 500 internal server error. It can take up
There's this one service that keeps going down every few days. HTTP
Dealing With an Unstable Service
----------------Page (92) Break----------------
94
again for a few minutes:
threshold and open the circuit to stop other jobs from sending requests
On each failure, we need to check if the number of failures crossed a certain
Opening the Circuit
counter.
Cache::forget()
 which will delete the key from the cache thus reset the
If any of the requests to the service succeeds, we're going to call
During this time, we're going to increment the counter on each failure.
will expire and automatically be removed from the cache in 1 minute.
failures
Here we check if a                             counter doesn't exist and create it. The counter
}
      // Use the response to run the business logic.
    Cache::forget(         'failures'     );
    }
            return    $this  ->release(     600 );
        }
            Cache::increment(              'failures'     );
        }      else   {
            Cache::put(           'failures'     ,  1,  60 );
            if  (! Cache::get(       'failures'     )) {
      if  ($response->serverError()) {
        ->get(       '...'  );
        ->timeout(         10 )
    $response = Http::acceptJson()
{
public    function     handle   ()
key:
failures during a period of time. We're going to store this count in a cache
To implement this pattern, we need to count the number of consecutive
----------------Page (93) Break----------------
95
release the job immediately:
Now before running the job, we need to check if the circuit is open and
Checking for an Open Circuit
timestamp and expires after 10 minutes.
10, we're going to store a lock in the cache that holds the current
Here if the number of consecutive failures in a one-minute window crosses
}
      // ...
    }
            return    $this  ->release(     600 );
        }
            Cache::put(           'circuit:open'       , time(),      600 );
            if  (Cache::get(      'failures'     ) >   10 ) {
            // ...
      if  ($response->serverError()) {
      //
      // ...
{
public    function     handle   ()
----------------Page (94) Break----------------
96
Here's the full code:
circuit is the opposite. (Open = don't send requests, Closed = send).
and it still confuses me a bit. An open circuit means                                  no flow     , a closed
Notice:     I studied electrical and mechanical engineering for a few years
many requests once the circuit closes again.
The reason for the random delay is to prevent flooding the service with too
delay varying between 1 and 120 seconds after the circuit closes back again.
If the circuit is open, we're going to release the job back to the queue with a
}
      // ...
        ->get(       '...'  );
        ->timeout(         10 )
    $response = Http::acceptJson()
    }
        );
            $lastFailureTimestamp +                   600  + rand(    1,  120 )
            return    $this  ->release(
      if  ($lastFailureTimestamp = Cache::get(                  'circuit:open'       )) {
{
public    function     handle   ()
----------------Page (95) Break----------------
97
recover before retrying the jobs.
The circuit will remain open for 10 minutes giving time for the service to
and opens the circuit if more than 10 consecutive failures were recorded.
Now we have our circuit breaker in place, it monitors the number of failures
code example as clear as possible.
Notice:     Some refactoring can be done here, but I wanted to keep the
}
      // Use the response to run the business logic.
    Cache::forget(         'failures'     );
    }
            return    $this  ->release(     600 );
        }
            Cache::put(           'circuit:open'       , time(),      600 );
            if  (Cache::get(      'failures'     ) >   10 ) {
        }
            Cache::increment(              'failures'     );
        }      else   {
            Cache::put(           'failures'     ,  1,  60 );
            if  (! $failures = Cache::get(             'failures'     )) {
      if  ($response->serverError()) {
        ->get(       '...'  );
        ->timeout(         10 )
    $response = Http::acceptJson()
    }
        );
            $lastFailureTimestamp +                   600  + rand(    1,  120 )
            return    $this  ->release(
      if  ($lastFailureTimestamp = Cache::get(                  'circuit:open'       )) {
{
public    function     handle   ()
----------------Page (96) Break----------------
98
run even though the circuit is open. We'll call this state "half-open".
to release the job to be retried later. Otherwise, we're going to let this job
If less than 8 minutes have passed since the circuit was opened, we're going
}
      // ...
    }
        }
            $halfOpen =             true  ;
        }      else   {
            );
                $lastFailureTimestamp +                     600  + rand(    1,  120 )
                  return    $this  ->release(
            if  (time() - $lastFailureTimestamp <                  8 *  60 ) {
      if  ($lastFailureTimestamp = Cache::get(                  'circuit:open'       )) {
{
public    function     handle   ()
request fails, we're going to keep the circuit open for 10 more minutes.
immediately and allow new coming jobs to reach the service. If that test
closes again. If that request succeeds, we're going to close the circuit
It'll be a good idea to test the service with a single request before the circuit
was still down—and opens the circuit again.
10 requests before our circuit breaker reaches the threshold—if the service
The circuit will remain open for 10 minutes. Once it closes, we'll have to try
Checking If We Should Close the Circuit
immediately with a random delay.
If the circuit was open, jobs are going to be released back to the queue
----------------Page (97) Break----------------
99
Here's the final result:
removing the cache key to allow jobs to run normally.
open for another 10 minutes. Otherwise, we're going to close the circuit by
If the test request fails, we're going to reset the timer and keep the circuit
Cache::forget(       'circuit:open'       );
Cache::forget(       'failures'     );
}
      // ...
    }
            return    $this  ->release(     600 );
        Cache::put(         'circuit:open'       , time(),      600 );
      if  ( isset  ($halfOpen)) {
if  ($response->serverError()) {
jobs from running.
the half-open state, you'll need to implement a lock to prevent other
might be considered test jobs. If you want exactly one job to run in
Notice:     Depending on the number of workers running, multiple jobs
----------------Page (98) Break----------------
100
}
      // Use the response to run the business logic.
    Cache::forget(         'circuit:open'       );
    Cache::forget(         'failures'     );
    }
            return    $this  ->release(     600 );
        }
            Cache::put(           'circuit:open'       , time(),      600 );
            if  (Cache::get(      'failures'     ) >   10 ) {
        }
            Cache::increment(              'failures'     );
        }      else   {
            Cache::put(           'failures'     ,  1,  60 );
            if  (! $failures = Cache::get(             'failures'     )) {
        }
                  return    $this  ->release(     600 );
            Cache::put(           'circuit:open'       , time(),      600 );
            if  ( isset  ($halfOpen)) {
      if  ($response->serverError()) {
        ->get(       '...'  );
        ->timeout(         10 )
    $response = Http::acceptJson()
    }
        }
            $halfOpen =             true  ;
        }      else   {
            );
                $lastFailureTimestamp +                     600  + rand(    1,  120 )
                  return    $this  ->release(
            if  (time() - $lastFailureTimestamp <                  8 *  60 ) {
      if  ($lastFailureTimestamp = Cache::get(                  'circuit:open'       )) {
{
public    function     handle   ()
----------------Page (99) Break----------------
101
Why 10 seconds? If we have 10 workers all concurrently processing a job
seconds for the circuit breaker to trip if the service is not responding.
However, depending on the number of workers running, it'll take at least 10
other jobs as normal.
run until the circuit closes again. During this time, workers will process
Now, the circuit breaker will trip after 10 failures and this job is not going to
}
      // Release to be retried.
      // breaker work.
      // Increment the failures and do the rest of the circuit
}  catch   (ConnectionException $e) {
        ->get(       '...'  );
        ->timeout(         10 )
    $response = Http::acceptJson()
try  {
our circuit breaker logic:
To prepare for that situation, we're going to catch this exception and run
seconds.
ConnectionException
to get a                                           if the service doesn't respond within those 10
Given that we set a 10-second timeout while making requests, we're going
    ->get(     '...'  );
    ->timeout(       10 )
$response = Http::acceptJson()
status errors, but it also doesn't respond at all sometimes.
That service from the previous challenge is not only responding with 500
That Service Is Not Even Responding
----------------Page (100) Break----------------
102
concurrency limiter that comes with Laravel:
Instead of changing your worker configurations, you could use the
Using Redis Limiters
known as Bulkheading.
Limiting the effect of failure to only 5 workers is a simple form of a pattern
slow
unstable service to the                         queue.
From now on, we're going to push all the jobs communicating with the
slow
 queue while other workers are processing other jobs.
That way, a maximum of 5 workers could be stuck processing jobs from the
php artisan queue:work --queues=                default
The other five workers with the following configurations:
php artisan queue:work --queues=slow,                  default
example, we start 5 workers with these configurations:
workers to consume jobs that communicate with this service. So for
To prevent this from happening, we can dedicate a limited number of
Bulkheading
timeout. No other jobs will be processed.
During those 10 seconds, our workers will be waiting for the requests to
timeouts and the circuit breaker counts the failure.
that calls this service, each job will take 10 seconds before the HTTP request
----------------Page (101) Break----------------
103
be processed.
occupied, it's going to release it right away giving a chance for other jobs to
job at the same time. If another worker picks that job up while all 5 slots are
With the limiter configurations above, only 5 workers will be running this
    });
            return    $this  ->release(     10 );
    },    function     ()  {
            // ...
        ->get(       '...'  );
        ->timeout(         10 )
        $response = Http::acceptJson()
            //
            // ...
    ->then(     function     ()  {
    ->limit(      5)
Redis::funnel(       'slow_service'       )
----------------Page (102) Break----------------
104
App/Jobs/Middleware
creating a                                             directory and adding the middleware there.
RateLimitingJobMiddleware
The                                                      class can be added anywhere. I prefer
$next($job)                         handle()
have                           which is running the                               method of our job.
then()
run the first callback passed to the                                  method. Inside that callback, we
a duration rate limiter. If the limiter was able to acquire a lock, it's going to
When our job runs through this middleware, it's going to be wrapped inside
}
    }
            });
                $job->release(               60 );
            },        function     ()  use  ($job)    {
                $next($job);
            ->then(         function     ()  use  ($job, $next)       {
            ->every(          60 )
            ->allow(          5)
        Redis::throttle(            'job-limiter'      )
      {
      public    function     handle   ($job, $next)
{
class   RateLimitingJobMiddleware
Here's an example middleware:
pipeline of middleware.
Similar to the HTTP middleware, Laravel allows us to run our job inside a
to be used in several other jobs, so extracting it somewhere is a good idea.
In addition to adding noise around the actual job logic, this code might need
well as a circuit breaker.
that's not related to the job itself; we had to apply some rate-limiting as
In the last few challenges, we had to write a lot of code in our job class
Refactoring to Job Middleware
----------------Page (103) Break----------------
105
__construct()
Now inside the middleware class, we'll add a                                                         method:
}
    ];
            new  RateLimitingJobMiddleware(             $this  ->customer->id)
      return    [
{
public    function     middleware     ()
For example, let's pass the key to be used for the limiter.
While constructing the middleware object, you may pass any parameters.
}
      return    [ new  RateLimitingJobMiddleware];
{
public    function     middleware     ()
method that returns an array:
middleware
To register the middleware inside your job, you need to add a 
Registering Middleware
----------------Page (104) Break----------------
106
look:
CircuitBreakerJobMiddleware
Here's how the handle method of the                                                                                   may
Implementing the Circuit Breaker in a Middleware
release the job back to the queue if multiple calls to the service fail.
service is slow using the Bulkheading pattern. It'll also open the circuit and
Having these middleware will prevent overtaking all the workers when the
}
    ];
            new  CircuitBreakerJobMiddleware(              'unstable_service'         )
            new  BulkHeadingJobMiddleware(             'slow_service'       ),
      return    [
{
public    function     middleware     ()
middleware
We can also register multiple middleware inside the                                                          method:
}
    }
            // ...
        )
                  $this  ->key
        Redis::throttle(
      {
      public    function     handle   ($job, $next)
    }
            $this  ->key = $key;
      {
      public    function     __construct     ($key)
      public    $key;
{
class   RateLimitingJobMiddleware
----------------Page (105) Break----------------
107
failures exceed the threshold.
failures count. Or, we trip the circuit breaker and open the circuit if the
ConnectionException
Here we handle a server error or a                                                              and increment the
}
    }
            $this  ->handleFailure($job);
    }    catch   (ConnectionException $e) {
        }
                  $this  ->handleFailure($job);
            if  ($e->response->serverError()) {
    }    catch   (RequestException $e) {
            $this  ->closeCircuit();
            // open and reset the failures counter.
            // If the job passes, we'll close the circuit if it's
        $next($job);
      try  {
      // running the job and catch exceptions.
      // If the circuit is closed or half-open, we will try
    }
        );
            rand(        1,  120 )
                  $this  ->secondsToCloseCircuit +
                  $this  ->lastFailureTimestamp +
            return    $job->release(
      if  (!   $this  ->shouldRun()) {
      // Check if the circuit is open and release the job.
      $this  ->lastFailureTimestamp = Cache::get(                  'circuit:open'       );
{
public    function     handle   ($job, $next)
----------------Page (106) Break----------------
108
handle()
Inside the                       method of the job class, we can write that file to disk
CompressAndStoreVideo::dispatch($content);
);
    request()->file(          'video'   )->getPathname()
$content = app(       'files'   )->sharedGet(
upload, we're going to pass its binary representation:
One way of doing so is using binary serialization. Instead of passing the file
To be able to send that video to the queue, we need to serialize it ourselves.
Serialization of         'Illuminate\Http\UploadedFile'                is not allowed
the following exception:
constructor, PHP will attempt to serialize that file. However, it will fail with
stores it in the queue. That means if we pass a file upload to the job
We mentioned earlier that Laravel takes a job object, serializes it, and then
Queueing With File Uploads
}
    }
        );
            $request->file(             'video'   )
        CompressAndStoreVideo::dispatch(
      public    function     upload   ($request)      {
class   VideoUploadController          {
then sends it to storage. The approach the developer took was:
to receive an uploaded video from the browser, compresses that file, and
Here's another challenge I found on the forums where the backend needs
Processing Uploaded Videos
----------------Page (107) Break----------------
109
relationships loaded:
of the class, the name of the database connection, and names of any
ModelIdentifier
The                                   is a simple instance that holds the model ID, the name
payload.
Model               ModelIdentifier
 instance to a                                      instance to reduce the size of the
simple and as small as possible. Laravel by default takes care of converting a
When working with queued jobs, we always want to keep our payload as
Reducing the Payload Size
storing data in memory.
memory isn't unlimited. So, you need to be very careful when it comes to
in mind that your jobs are stored in the Redis instance's memory and
In addition to all this, if you're using the Redis queue driver, you must keep
drivers such as SQS, which only allows a message payload size of 256 KB.
Moreover, you're limited by the maximum payload size of some queue
downloaded and the job will have to be loaded into your server's memory.
queue immediately due to a rate limiter, the payload will still need to be
the job is picked up by the worker. Even if the job was released back to the
Having a large payload means there'll be a considerable overhead each time
entire payload and unserialize it so the job can run.
queue store, and each time a worker picks the job up it's going to read the
CompressAndStoreVideo
The serialized version of our                                                             job will be sent to the
Job Payload Size
job payload which increases its size dramatically.
Using binary serialization works, but it leads to storing the entire file in your
and then start processing it.
----------------Page (108) Break----------------
110
temporary file:
process it, store the output in a permanent location, and then delete the
Now inside our job, we can load the video file from the temporary location,
CompressAndStoreVideo::dispatch($temporaryFilePath);
                    ->store(              'uploaded-videos'        );
                    ->file(             'video'   )
$temporaryFilePath = request()
reference to the file to the queue:
We can use this pattern with our video processing challenge and only send a
Check Pattern.
being processed. This is known as Reference-Based Messaging or the Claim-
Model
Laravel uses this information to build a fresh                                       instance when the job is
}
    }
            $this  ->connection = $connection;
            $this  ->relations = $relations;
            $this  ->class = $class;
            $this  ->id = $id;
      {
    )
        $connection
        $relations,
        $id,
        $class,
      public    function     __construct     (
{
class   ModelIdentifier
----------------Page (109) Break----------------
111
time:
temporary file—if it wasn't deleted already, after a reasonable amount of
the temporary file. In that case, you can dispatch a job to delete the
However, if you want to manually retry this job later, then you must keep
}
    );
            $this  ->temporaryFilePath
    app(    'files'   )->delete(
{
public    function     failed   (Exception $e)
failed()
the temporary file using the                                   method in our job class:
local disk. If we are not going to retry the job manually later, we can delete
When the job fails, the temporary file will still be occupying a space in our
the user to retry the upload.
table. You can later retry this job manually or you can just report failure to
failed_jobs
If this job fails, Laravel is going to store it inside the                                                 database
Handling Job Failure
}
    );
            $this  ->temporaryFilePath
    app(    'files'   )->delete(
    );
            $this  ->temporaryFilePath
    $newFile = VideoProcessesor::compress(
{
public    function     handle   ()
----------------Page (110) Break----------------
112
in the logs, then we delete the job from the queue so it's not retried again.
Here we check if the file doesn't exist and report an exception to be stored
}
      // ..
    }
            return    $this  ->delete();
        );
                  new  \ Exception    ('Temporary file not found!'             )
        report(
    )) {
            $this  ->temporaryFilePath
      if  (! app(    'files'   )->exists(
{
public    function     handle   ()
file still exists before running the job:
handle()
Now in the                         method of our job, we'll need to check if the temporary
of 15 minutes.
Warning:         The Amazon SQS queue service has a maximum delay time
}
    );
        now()->addHours(            24 )
    DeleteFile::dispatch(            $this  ->temporaryFilePath)->delay(
{
public    function     failed   (Exception $e)
----------------Page (111) Break----------------
113
active
times until the network status changes to                                         .
active. This job may be released back to the queue and attempted a few
If a network doesn't exist, we create a new one and wait for it to become
}
      return    $this  ->release(     120 );
      // Check again after 2 minutes.
    }
            return    $this  ->release(     120 );
            // to see if it became active.
            // Create the network and check again after 2 minutes
        Network::create(...);
      if  (!$network) {
    }
            return   ;
            // we don't need to do anything.
            // If we have a network and it's active already, then
      if  ($network && $network->isActive()) {
    $network = Network::first();
{
public    function     handle   ()
handle                 EnsureANetworkExists
The                 method of our                                                   job may look like this:
active
resource from the preceding step is                                     .
active
resource until the state becomes                                   . We can't run a step until the
provisioning
the process for us with a                                          state and we'll have to monitor the
Each of these steps may take up to 5 minutes to complete. AWS will start
network, give that network internet access, and then create the database.
database on the AWS cloud platform. To do that, we need to have a
In this challenge, we want our users to be able to provision a serverless
Provisioning a Serverless Database
----------------Page (112) Break----------------
114
resources we created in case any of the steps fail.
These 3 jobs need to run one after the other. We also need to clean the
}
      return    $this  ->release(     120 );
    }
            return    $this  ->release(     120 );
        );
                  $this  ->database
        $network->attachDatabase(
      if  (!   $this  ->database->isAttached()) {
    }
            return   ;
      if  ( $this  ->database->isActive()) {
    $network = Network::first();
{
public    function     handle   ()
to the network and monitors its status until it becomes active:
CreateDatabase
Finally, the                                  job creates the database instance by attaching it
}
      return    $this  ->release(     120 );
    $network->addInternetAccess();
    }
            return   ;
      if  ($network->hasInternetAccess()) {
    $network = Network::first();
{
public    function     handle   ()
EnsureNetworkHasInternetAccess
The                                                                job works in a similar fashion:
----------------Page (113) Break----------------
115
not used by any other resource. Same with removing the network entirely.
Before removing internet access from the network, we need to ensure it's
complicated.
simply mean deleting all resources created, in our case, it's a bit more
occurred while we're trying to create the database. In some cases that may
In case of failure, we need a way to rollback any changes that might have
Handling Failure
the chain is dispatched or fails and the whole chain is deleted.
report completion, it'll be retried until it either succeeds and the next job in
Unlike batches, jobs inside a chain are processed in sequence. If a job didn't
CreateDatabase
database model to the                                              job.
provisioning                                       Bus::chain
. Then, we dispatch the chain using                                             and pass the
First, we're going to create a database record in the database with status
)->dispatch();
      new  CreateDatabase($database)
      new  EnsureNetworkHasInternetAccess(),
      new  EnsureANetworkExists(),
Bus::chain(
]);
      'status'     =>   'provisioning'
$database = Database::create([
Here's how we can use this to dispatch our jobs:
Laravel's command bus provides a method for dispatching a chain of jobs.
Dispatching a Chain of Jobs
committed successfully or everything is rolled back to the original state.
You can think of it as a database transaction where all the updates are
----------------Page (114) Break----------------
116
catch()
:
To run this compensating transaction, we can attach it to the chain using
keeping the network.
access—no active databases—we can only remove internet access while
However, if it is used by other resources but they don't need internet
means it's safe to delete it so it doesn't cost us while not being used.
First, we check if the network isn't attached to any other resources, that
}
    $network->removeInternetAccess();
if  (! $network->activeDatabases()->count()) {
}
      return   ;
    $network->delete();
if  (! $network->usedByOtherResources()) {
$network = Network::first();
Here's how it may look:
"Compensating Transaction                     ".
This process of intelligently undoing the effect of a chain of jobs is called a
----------------Page (115) Break----------------
117
and attempts to pick up another job.
attempts. This is done before the worker removes the job from the queue
catch()
The closure passed to                               will be invoked after a job exhausts all the
Keeping the Compensating Transaction Short
catch()
triggered after the closure from the                                      method is invoked.
failed()
Notice:     The                    method inside the failed job will also be
retries of a job are exhausted.
catch()
configured retries.                            will not be invoked until all configured
Notice:     When we say a job              failed   , it means it has consumed all
and the compensating transaction will run.
catch()
If any job in the chain fails, the closure passed to                                           will be invoked
})->dispatch();
    }
        $network->removeInternetAccess();
      if  (! $network->activeDatabases()->count()) {
    }
            return   ;
        $network->delete();
      if  (! $network->usedByOtherResources()) {
    $network = Network::first();
)->catch(    function    ()  {
      new  CreateDatabase($database)
      new  EnsureNetworkHasInternetAccess(),
      new  EnsureANetworkExists(),
Bus::chain(
----------------Page (116) Break----------------
118
})->dispatch();
    RemoveUnusedNetworkResources::dispatch($network);
    $network = Network::first();
)->catch(    function    ()  {
      // ...
Bus::chain(
work, you can dispatch another queued job that has its own timeout:
failed()
 method as short as possible. If you need to perform some lengthy
catch()
So, always try to keep the tasks running inside                                              or inside a job's
you will end up in a state where the system is inconsistent.
catch()
from                   exceeds the job timeout, the worker will exit immediately and
If the time the job took to run plus the time spent executing the closure
----------------Page (117) Break----------------
119
TransformChunk
chunks and then we can dispatch a batch with all the                                                                 jobs:
ExtractData
So, the                            job is going to transform the spreadsheet into multiple
thus generate the report faster.
smaller chunks. This will allow us to work on these chunks in parallel and
While extracting data from the spreadsheet, we're going to split it into
Chaining and Batching
GenerateSummary
StoreData
TransformChunk
ExtractData
To keep our jobs short, we're going to have a separate job for each step:
form, and then generating the final summary.
transforming it into a simpler form that we can query, storing that new
Given a large spreadsheet, this challenge is all about reading the data,
more efficient manner.
allow us to respond faster to the user and also utilize our resources in a
complicated and time-consuming. Running this task in the background will
The size and structure of data can make generating reports very
Generating Complex Reports
----------------Page (118) Break----------------
120
can generate a summary out of this data:
TransformChunk
multiple                                  jobs and store them in our database. Only then, we
Now after the batch runs, we need to collect the parts created by the
Dispatching a Chain After the Batch Finishes
transforming the data in this chunk.
receive the chunk as a constructor parameter and will be responsible for
TransformChunk
extraction step and dispatches a batch of                                                         jobs. Each job will
When the closure runs, it's going to collect the chunks created in the
closure which will be serialized to a string format and sent to the queue.
in the chain. In that case, instead of a job object, we're going to dispatch a
ExtractData
Once the                              job finishes, Laravel is going to dispatch the next job
dispatched in a chain.
ExtractData
report generation process, we pass that model to the                                                            job that's
Here we created a report model that holds details about the progress of the
])->dispatch();
    }
        Bus::batch($jobs)->dispatch();
        );
            TransformChunk::class
        $jobs = collect($report->chunks)->mapInto(
      function     ()  use  ($report)     {
      new  ExtractData($report),
Bus::chain([
$report = Report::create([...]);
----------------Page (119) Break----------------
121
Here's the full code for the process:
END
->    RUN GenerateSummary
THEN
->    RUN StoreData
THEN
->    DISPATCH a chain
THEN
->    RUN all TransformChunk jobs from the batch
THEN
->    DISPATCH multiple TransformChunk jobs
THEN
->    RUN ExtractData
START
To give you a clearer image of what we built, here's an execution plan:
StoreData        GenerateSummary
that runs                          and                                 in sequence.
then()
Here we're using the                           method from the batch and dispatching a chain
})->dispatch();
    ])->dispatch();
            new  GenerateSummary($report)
            new  StoreData($report),
    Bus::chain([
Bus::batch($jobs)->then(            function    ()  use ($report)     {
);
    TransformChunk::class
$jobs = $report->chunks->mapInto(
----------------Page (120) Break----------------
122
ReportGenerationPlan
To make it easier to read, let's create a                                                                 class:
complex, it's going to be very confusing.
The code from above can be a little confusing. And if the process is more
Making It More Readable
])->dispatch();
    }
        })->dispatch();
            ])->dispatch();
                        new  GenerateSummary($report)
                        new  StoreData($report),
            Bus::chain([
        Bus::batch($jobs)->then(                function    ()  use  ($report)     {
        );
            TransformChunk::class
        $jobs = $report->chunks->mapInto(
      function     ()  use  ($report)     {
      new  ExtractData($report),
Bus::chain([
$report = Report::create();
----------------Page (121) Break----------------
123
Dispatching a chain to extract the data
This class represents our execution plan with its 3 steps:
buggy.
$this                                                    $this
 inside closures. Serialization of a closure that contains                                           is
Warning:         Always use static methods in your plan classes to avoid using
}
    }
        ])->dispatch();
                  new  GenerateSummary($report)
                  new  StoreData($report),
        Bus::chain([
      {
      private    static    function     step3  ($report)
    }
        ->dispatch();
        })
                  static   ::step3($report);
        ->then(       function    ()  use  ($report)     {
        Bus::batch($jobs)
        );
            TransformChunk::class
        $jobs = $report->chunks->mapInto(
      {
      private    static    function     step2  ($report)
    }
        ])->dispatch();
            }
                        static   ::step2($report);
                  function     ()  use  ($report)     {
                  new  ExtractData($report),
        Bus::chain([
      {
      public    static    function     start  ($report)
class   ReportGenerationPlan          {
----------------Page (122) Break----------------
124
chains and batches we dispatch:
catch()
We can then call that method from inside the                                               closures for the
}
    ]);
            'status'     =>   'failed'
    $report->update([
      // Run any cleaning work ...
{
private    static    function     failed   ($report)
ReportGenerationPlan
:
temporary data. To do that, we can add a new static method to the
In case of failure, we might want to clean any unnecessary files or
Handling Failure
ReportGenerationPlan:::start($report);
$report = Report::create([...]);
start()
To start executing the plan, we'll only need to call                                            :
Dispatching a chain to store the results and generate a summary
Dispatching a batch to transform all chunks
----------------Page (123) Break----------------
125
}
    }
        ->dispatch();
        })
                  static   ::failed($report);
        ->catch(        function    ()  use  ($report)     {
        ])
            ...
        Bus::chain([
      {
      private    static    function     step3  ($report)
    }
        ->dispatch();
        })
                  static   ::failed($report);
        ->catch(        function    ()  use  ($report)     {
        ->then(...)
        Bus::batch($jobs)
            // ...
      {
      private    static    function     step2  ($report)
    }
        ->dispatch();
        })
                  static   ::failed($report);
        ->catch(        function    ()  use  ($report)     {
        ])
            ...
        Bus::chain([
      {
      public    static    function     start  ($report)
class   ReportGenerationPlan          {
----------------Page (124) Break----------------
126
messages by the customer and sort them using a timestamp:
database table that stores all incoming messages. We can group these
To achieve this, we're going to create a secondary queue. This queue is a
Secondary Queue
receives message 2.
Adam. But we don't want to delay message 3 that's sent to Jane until Adam
from Telegram to our app customer Adam is sent before message 2 to
Telegram and sending it to Intercom. We want to make sure message 1
To simplify the challenge, let's assume we're only receiving messages from
1 was sent.
To guarantee message delivery, we want to send message 2                                             only    if message
successfully before the job for message 1 is retried.
Meanwhile, message 2 came and its job was processed and sent
experienced an issue so the job was released back to the queue.
For example; while message 1 is being processed, the support platform
guarantee our workers will pick those messages up in the correct order.
a webhook. If we dispatch a job for each message we receive, there's no
Each messaging platform we integrate with sends us the messages by calling
customers.
challenge here is to guarantee message delivery order for each of the app
platforms and channels them into a single customer support platform. The
An app that aggregates messages coming from different social media
Here's an interesting challenge I received via email.
Message Aggregation
----------------Page (125) Break----------------
127
only:
customer and push jobs in a chain that's allocated to the customer's jobs
messages
However, we need to find a way to query the                                                   table for each
they're added. This is perfect for our use case.
job chains. Jobs in a chain are guaranteed to run in the order in which
In previous challenges, we learned that Laravel ships with an API to dispatch
Dispatching a Messenger Job
SELECT    *  FROM   messages      WHERE   customer =       "Adam"    ORDER   BY  timestamp
query like:
To find the messages in the queue for a particular customer we can run a
}
      "timestamp"     :  "1593492150"
      "customer"     :  "Adam"   ,
      "message"    :  "Message 2 to Adam"         ,
{
}
      "timestamp"     :  "1593492166"
      "customer"     :  "Jane"   ,
      "message"    :  "Message 3 to Jane"         ,
{
}
      "timestamp"     :  "1593492111"
      "customer"     :  "Adam"   ,
      "message"    :  "Message 1 to Adam"         ,
{
----------------Page (126) Break----------------
128
database:
Now inside the job, we're going to run a query to collect messages from the
Messenger::dispatch($customer);
// On customer activation
and pushes the jobs in the chain under its control:
messages
activated. This job is going to keep an eye on the                                                database table
To do that, we're going to push a Messenger Job once a customer account is
])->dispatch();
      // ...
      new  ProcessMessage(        'message 2'     ),
      new  ProcessMessage(        'message 1'     ),
Bus::chain([
----------------Page (127) Break----------------
129
after a few rounds and won't process messages.
to the queue for an unlimited number of times. Otherwise, it will fail
$tries = 0
Notice:     Make sure you set                                  so the job may be released back
queue to run again after 5 seconds.
If no messages are available, the job is going to release itself back to the
itself at the end of the chain so the job runs again after processing all jobs.
After adding all messages to the chain, it's going to put a new instance of
Messenger
for that customer and put them in a chain under the                                                        job.
Messager
When the                         job runs for a customer, it's going to collect messages
}
    );
            new  self  ($this  ->customer)
      $this  ->chained[] =        $this  ->serializeJob(
      // the end of the chain
      // Put another instance of the messenger job at
    }
        );
                  new  ProcessMessage($message)
             $this  ->chained[] =        $this  ->serializeJob(
            // Put each message in the chain...
      foreach    ($messages       as  $message) {
    }
            return    $this  ->release(     5);
      if  (! $messages->count()) {
                ->get();
                ->orderBy(             'timestamp'     )
                ->where(            'status'    ,  'pending'    )
    $messages = Messages::where(                'customer'     ,  $this  ->customer->id)
{
public    function     handle   ()
----------------Page (128) Break----------------
130
failure ourselves:
For that reason, we need to let the job retry indefinitely and handle the
the chain will never run and the customer will stop receiving new messages.
This job has to be fault-tolerant; if the job is marked as failed, next jobs in
}
    ]);
            'status'     =>   'sent'
      $this  ->message->update([
    Intercom::send(         $this  ->message);
{
public    function     handle   ()
ProcessMessage               handle()
Inside the                                   job, the                      method may look like this:
Sending Messages
process messages for other customers.
for this customer. Other instances of the job may also running to collect and
This chain is going to stay alive indefinitely looking for messages to process
->    ...
->    RUN Messenger
THEN
->    RUN ProcessMessage             for  job   2
THEN
->    RUN ProcessMessage             for  job   1
THEN
->    Messenger puts a            new  instance of itself in the chain
->    Messenger puts           2 messages into the chain
->    RUN Messenger
START
Here's how the execution plan may look:
----------------Page (129) Break----------------
131
the results to only 10 messages on each run:
messages
Instead of collecting all jobs from the                                        database table, we can limit
driver and system resources.
have a huge payload and that can be a problem depending on our queue
chain. That means if we chain too many jobs, the first job in the chain will
Laravel stores the chain's jobs payloads in the payload of the first job in that
Minding the Payload Size
report the incident, skip the job, and run the next job in the chain.
same time, we check if the job has been attempted more than 5 times,
$tries = 0
Here we set                               so the worker never marks the job as failed. At the
}
    ]);
            'status'     =>   'sent'
      $this  ->message->update([
    Intercom::send(         $this  ->message);
    }
            return   ;
            // Return immediately so the next job in the chain is run.
        Log::error(...);
            // Log the failure so we can investigate
      if  ( $this  ->attemps() >        5) {
{
public    function     handle   ()
public    $tries =       ;
0
----------------Page (130) Break----------------
132
Messenger
instance of the                             job so the customer's messages get processed.
If the customer account was activated again, we will have to dispatch a new
it's going to report the failure and it will not be retried again.
Messenger
Now if the                          job runs and finds the customer account deactivated,
}
      //...
    $messages =         //...
    }
        );
                  new  \ Exception    ('Customer account is not active!'                );
            return    $this  ->fail(
      if  (!   $this  ->customer->is_active) {
{
public    function     handle   ()
Messenger
on each run of the                               job, we're going to check for this flag:
is_active = true
To do that, we can add a flag on the customer model                                                                       and
deactivate a specific customer's account.
want to find a way to remove this job from the queue in case we decided to
Messager
Now we have a                              job in queue for each customer at all times. We
Deactivating a Customer Account
            ->get();
            ->limit(          10 )
            ->orderBy(...)
            ->where(...)
$messages = Messages::where(...)
----------------Page (131) Break----------------
133
orders the customer has made along with a few other metrics, we'll want
UpdateCustomerMetrics
The                                              listener updates the cache with the number of
the listeners.
handle()
Once the event is fired, Laravel is going to call the                                               method of all
}
    }
            return    redirect(     '/thanks'    );
        event(       new  NewOrderSubmitted($order));
            // ...
      {
      public    function     store  ()
class   OrderController       {
NewOrderSubmitted
The                                       event is fired from a controller action:
}
    ];
        ],
            SendGiftCoupon::class,
            SendInvoice::class,
            UpdateCustomerMetrics::class,
        NewOrderSubmitted::class => [
      protected     $listen = [
{
class   EventServiceProvider           extends    ServiceProvider
NewOrderSubmitted
 event has several listeners:
In an application that's built using event-driven programming, a
Here's a challenge I ran into on a forum post.
Rewarding Loyal Customers
----------------Page (132) Break----------------
134
timeout, retryUntil, delay, connection, and queue:
Inside a queued listener, we can configure the job attempts, backoff,
handle()
 method right away.
telling Laravel to send this listener to the queue instead of calling the
ShouldQueue
By implementing the                                        interface on the listener classes, we're
}
    }
      {
      public    function     handle   (NewOrderSubmitted $event)
{
class   SendGiftCoupon        implements      ShouldQueue
}
    }
      {
      public    function     handle   (NewOrderSubmitted $event)
{
class   SendInvoice      implements      ShouldQueue
use  Illuminate     \Contracts    \Queue  \ShouldQueue     ;
Dispatching Listeners to The Queue
/thanks
emails are sent before they're redirected to the                                              page.
listener can be done later. We don't want the user to wait until those two
SendGiftCoupon
rewarding the customer by sending a gift coupon in the 
SendInvoice
On the other hand, sending the invoice in the                                                      listener and
dashboard they'll see correct numbers.
this listener to run immediately so that when the customer views their
----------------Page (133) Break----------------
135
looks:
handle()                  SendGiftCoupon
Here's how the                            method of the                                       queued listener
a reward after each purchase.
loyalty points system in place that determines if the customer is eligible for
customers don't get rewarded with a gift coupon on each order. There's a
On each new order, we must send an invoice email. But on the other hand,
Conditionally Sending Gift Coupons
}
      //
{
public    function     failed   (NewOrderSubmitted $event, $e)
fails:
failed()
We can also define a                               method which will be called if the listener job
}
    }
            return    now()->addHours(        5);
      {
      public    function     retryUntil     ()
      public    $queue =      'mail'   ;
      public    $connection =        'redis'   ;
      public    $delay =      10 ;
      public    $backoff = [      5,  20 ];
      public    $timeout =       40 ;
      public    $tries =      3;
{
class   SendInvoice      implements      ShouldQueue
----------------Page (134) Break----------------
136
shouldQueue
we're going to add a                                     method to our listener:
right when the order is placed not when the queued job runs. To do that,
To solve the problems from above, we need to be able to make the decision
Making the Decision Early
anything when they run.
Those jobs will reserve a spot in our queue while they're not going to do
coupon should be rewarded or not is a waste of resources.
purchase. Dispatching the job to the queue and then deciding if a gift
In addition to this, customers are not going to be rewarded on each
minutes.
by a worker; it might take a few milliseconds and it might take several
previous challenges, we have no control over when a job will be processed
time the order was made and the time the job runs. As we explained in
Now, here's the real challenge; the coupon eligibility can differ between the
reward or not.
Each time the job runs, it's going to check if the customer is eligible for a
}
    }
        }
            );
                        new  CouponGift($coupon)
            Mail::to($customer)->send(
            $coupon = Coupon::createForCustomer($customer);
            if  ($customer->eligibleForRewards()) {
        $customer = $event->customer;
      {
      public    function     handle   (NewOrderSubmitted $event)
{
class   SendGiftCoupon        implements      ShouldQueue
----------------Page (135) Break----------------
137
the queue with jobs that won't run.
the decision more accurate, and also save valuable resources by not filling
That way we check the eligibility once the order is placed which will make
the listener will not be sent to queue.
call it before sending the listener to the queue. If the method returns false,
When Laravel detects this method in a queued listener class, it's going to
}
    }
            return    $event->customer->eligibleForRewards();
      {
      public    function     shouldQueue     (NewOrderSubmitted $event)
    }
        );
                  new  CouponGift($coupon)
        Mail::to($customer)->send(
        $coupon = Coupon::createForCustomer($customer);
        $customer = $event->customer;
      {
      public    function     handle   (NewOrderSubmitted $event)
{
class   SendGiftCoupon        implements      ShouldQueue
----------------Page (136) Break----------------
138
ShouldQueue
Similar to queueing listeners, we can implement the                                                            interface
Queueying Notifications
has already run successfully.
considered failed and might be retried while the main task -deploying a site-
and throws an exception, in that case, our deployment job will be
This will also help us prevent the scenario where sending a notification fails
queue instead of sending them directly from inside the deployment job.
are sent after each deployment job, we're going to put that notification in a
To avoid delaying other jobs in our deployments queue until notifications
channel may throw an exception if the channel service is down.
all notifications can take some time. Also sending a notification on a specific
Depending on the size of the team and the notification preferences, sending
}
    );
            new  DeploymentSucceededNotification(                $this  ->deployment)
            $this  ->site->developers,
    Notification::send(
      // Deploy Site...
{
public    function     handle   ()
handle()
The                     method of our deployment job may look like this:
others prefer messaging platforms like Slack, Telegram, etc...
deployment. Some users prefer to receive a notification via email and
Here we want to send notifications to relevant users after each successful
Sending Deployment Notifications
----------------Page (137) Break----------------
139
class:
We also configure how a notification is queued from inside the Notification
times or report failure just like regular jobs.
If any of the notification sending jobs fail, they can be attempted multiple
and Slack channels, 6 notification jobs will be sent to the queue.
each channel. So if we're sending notifications to 3 developers on the Mail
A separate job to send a notification will be queued for each notifiable and
}
      // ...
{
                                                         implements      ShouldQueue
class   DeploymentSucceededNotification                extends    Notification
use  Illuminate     \Contracts    \Queue  \ShouldQueue     ;
use  Illuminate     \Notifications      \Notifictaion      ;
in the notification class to instruct Laravel to send it to queue:
----------------Page (138) Break----------------
140
You can also add public properties to the mailable class to configure tries,
job.
interface on the mailable class and Laravel will send the email in a queued
ShouldQueue
way as queueing notifications, you need to implement the 
Mailables instead of notifications. Queueing mailables works in the same
If we're only sending mail notifications, it might be more convenient to use
Using Mailables
}
      return    [ new  RateLimited];
{
public    function     middleware     ()
running:
We can also configure queue middleware to pass the jobs through before
}
    }
            //
      {
      public    function     failed   ($e)
    }
            return    now()->addHours(        5);
      {
      public    function     retryUntil     ()
      public    $queue =      'mail'   ;
      public    $connection =        'redis'   ;
      public    $delay =      10 ;
      public    $backoff = [      5,  20 ];
      public    $timeout =       40 ;
      public    $tries =      3;
{
                                                         implements      ShouldQueue
class   DeploymentSucceededNotification                extends    Notification
----------------Page (139) Break----------------
141
backoff, timeouts, and all the other queue configurations.
----------------Page (140) Break----------------
142
queued jobs in a Laravel application.
This part is a complete guide on designing, processing, and monitoring
about queues!
After reading through all the code challenges, I believe it's time to learn
Managing Queues
A Guide to Running and
----------------Page (141) Break----------------
143
A worker, under the hood, is an infinite loop that looks like this:
php artisan queue:work
Let's start a worker on this machine:
complete.
cycles per second. Each instruction it executes takes one or more cycles to
a processor that runs 2.7 GHz. That processor can produce 2,700,000,000
Let's start with a simple setup, a server with one dedicated vCPU backed by
One Dedicated vCPU
what to look for when configuring your servers to run Laravel queues.
that I'm going to tackle in this chapter. I want to give you a general idea of
Finding the ideal configuration for your use case is a complicated challenge
resources and you'll be losing money.
time to run, timeouts, and potential crashes. Allocating more-than-needed
having problems with high CPU usage, jammed queues, jobs taking more
Allocating less-than-needed resources to job processing and you'll start
multiple iterations until we find the best configuration for each use case.
Using the available compute resources in the most efficient way requires
Choosing the Right Machine
----------------Page (142) Break----------------
144
To avoid this, Laravel pauses a worker if it detects an empty queue:
CPU busy, even though the queue is empty.
trying to get jobs. That continuous non-stop communication will keep the
jobs, the process is still going to keep communicating with the queue store
Now let's think about the condition where the queue isn't always filled with
request, etc...
waiting for a response from a Redis server, a database server, an HTTP
Notice:     A process enters a waiting state due to different reasons;
utilized by other processes on the machine.
tries to fetch a new job. During this time, the processor cycles can be
process is going to wait for a response from the Redis instance each time it
other services. For example; if we're using the Redis queue driver, that
at all times, some of the time will be spent waiting for a response from
Even though this process is an infinite loop, it won't be using all CPU cycles
no job was found, the loop will continue searching over and over.
instructions needed to find the next available queued job and execute it. If
This worker process is going to use the CPU cycles available to execute the
}
    }
            $this  ->process($job);
      if  ($job) {
    $job =      $this   getNextJob();
while   ( true  ) {
----------------Page (143) Break----------------
145
On the other hand, if the jobs involve a lot of waiting, then we can run
processing on that server depends on how fast the processor is.
server. That worker is going to process one job at a time, so the rate of job
In case the jobs are CPU intensive, we can only run a single worker on that
is going to spend most of its time idle.
from running efficiently. However, if the jobs mostly wait, then the worker
utilize all the CPU cycles available preventing other processes on the server
If the jobs mostly execute CPU intensive operations, that worker is going to
depends on the kind of jobs it runs.
find jobs to run. The number of CPU cycles that worker is going to utilize
Now let's assume that our queues will always be full; a worker will always
Running More Workers
php artisan queue:work --sleep=               1
sleep
 option to the worker command:
--
We can control the number of seconds a worker pauses by providing the 
execute other instructions.
pauses for 3 seconds. During those 3 seconds, the processor is free to
Once the worker completes a cycle without being able to fetch any jobs, it
}
    }
        sleep(       3);
    }    else   {
            $this  ->process($job);
      if  ($job) {
    $job =      $this   getNextJob();
while   ( true  ) {
----------------Page (144) Break----------------
146
memory for your machine involves several factors and depends on the type
Similar to choosing the right CPU configurations, choosing the amount of
Choosing the Right Amount of RAM
if you're not sure yet about what you need.
that come with dedicated vCPUs so I recommend you start with this option
occasional bursts for brief periods of time. They are cheaper than machines
Shared vCPUs are a good option for low to medium workloads with
send you a warning because you are trying to take all the CPU for yourself.
the CPU. Moreover, if you push hard for too long, your server provider will
machines under heavy load, you will not be able to utilize the full power of
on the workload on the neighboring machines. If you share a vCPU with
In a machine with shared vCPUs, your ability to utilize CPU cycles depends
Using a Shared vCPU
nothing.
queue is being consumed fast then we are going to spend money for
server will hang. If we scale the machine to have too many vCPUs while the
If we add too many workers, we may reach 100% CPU utilization and the
depends on the type of jobs we are processing.
and thus process jobs faster. The number of workers we can run still
Scaling the server to have more vCPUs will allow us to run more workers
Adding More vCPUs
available CPU cycles.
This way we are going speed up job processing by efficiently utilizing
another worker may use the available CPU cycles to execute jobs.
multiple workers on this single-vCPU server. While one worker is idle,
----------------Page (145) Break----------------
147
After running each job, the worker will check the amount of memory used
memory_limit
 set in your php.ini file.
Warning:         That worker-level limit should be lower than the
php artisan queue:work --memory=                256
--memory
worker process. You can change the limit by using the                                                       option:
To prevent this, Laravel limits the memory consumption to 128MB for each
system in a corrupted state if it happens in the middle of processing a job.
will exit with a Fatal error. This immediate shutdown could leave your
If a worker process consumes all the memory allocated to PHP, the worker
SomeClass::$property = [];
// Flushing the cache when we're done.
SomeClass::$property[] = $item;
// Storing items in a static array.
singleton, you should clean that cache when you're done:
For example; if you are caching values in a static array or a property of a
used by each job.
all jobs picked up by that worker, you have to ensure you free the memory
Given that a Laravel worker uses a single daemon process that is used to run
But before scaling your servers, make sure your jobs clean after themselves.
a server with larger memory configuration.
hits its memory limits constantly and starts swapping to disk, then you need
If your jobs require high memory usage most of the time that your server
of jobs you are running.
----------------Page (146) Break----------------
148
by the PHP process and terminate the script if it exceeds the limit.
----------------Page (147) Break----------------
149
Let's configure Supervisor to start and monitor 4 worker processes:
sudo service supervisor restart
sudo apt-get install supervisor
any UNIX-like operating system:
One of the most popular tools is                      Supervisor        , which can be easily installed on
worker processes, monitor them, and restart any crashed or exited ones.
Luckily there are several process managing tools we can use to start the
But it's not ideal to have to manually start workers when they crash.
If you're using a monitoring tool, you'll be alerted when this crash happens.
Process crashing
Losing connection with the database
A job timing out
Reaching the memory limit
may exit for several reasons:
A worker is a PHP process that's supposed to run indefinitely. However, it
Keeping the Workers Running
----------------Page (148) Break----------------
150
to every process in the group.
If you explicitly instruct Supervisor to stop this group, the signal will be sent
stopasgroup
:
user.
forge
restarted if it exits or crashes. The processes will be run by the                                                system
Each process in this group will be started when Supervisor starts and auto-
autostart     autorestart          user
,                      , and            :
php artisan queue:work notifications --tries=                      3 --memory=     256
to create a process group with 4 processes that run the given command:
When Supervisor starts a program with the above configurations, it's going
command       numprocs
 and                   :
Here's a breakdown of the configuration keys from the above example:
Supervisor Configurations
/etc/supervisor/conf.d/notification-workers.conf
 file.
These configurations should be stored in a
stopwaitsecs=      3600
stdout_logfile=/home/forge/.forge/notifications-workers.log
numprocs=    4
user=forge
stopasgroup=      true
autorestart=      true
autostart=     true
process_name=%(program_name)s_%(process_num)                      02 d
command=php artisan queue:work notifications --tries=                          3 --memory=     256
[program:notification-workers]
----------------Page (149) Break----------------
151
supervisorctl stop
Using                                          will send a stop signal to the workers so they
supervisorctl stop all
You can also stop all workers on your machine using:
supervisorctl stop notification-workers:*
supervisorctl stop
 command:
stop some of the workers to allow it to breathe. To do that, you may use the
your server is running out of resources—for example—you may want to
There are cases where you need the workers to stop running; if you notice
Stopping Workers
of the processes crash or exit, they'll be started back.
Now Supervisor is going to start these 4 workers and keep them alive. If any
supervisorctl start notification-workers:*
supervisorctl update
supervisorctl reread
by running the following commands:
After creating this file on your system, you need to tell Supervisor about it
Starting Workers
the stop signal and forcefully terminating the process.
This is the amount of time Supervisor will give to a process between sending
stopwaitsecs
:
----------------Page (150) Break----------------
152
If you're using a different tool to manage your processes, you may use the
supervisorctl
can run the                                    without providing a password.
script, you need to make sure the unix user running the deployment
supervisorctl
Notice:     In order to be able to run                                           in your deployment
supervisorctl restart reports-workers:*
supervisorctl restart notification-workers:*
to your deployment script:
supervisorctl restart
application. To do that, you can add the                                                                     command
each deployment, you will need to restart all workers that run your
not reflect on the instance of the application the worker is running. So after
Being a long-lived process means any changes you deploy to your code will
Restarting Workers
supervisorctl start notification-workers:*
supervisorctl start
explicitly run                                            :
supervisorctl stop
stopped using                                               . To start them back, you have to
You should also know that Supervisor will not start any workers that were
finish running that job and exit gracefully before Supervisor terminates it.
That way if the worker receives a stop signal from Supervisor, it'll be able to
stopwaitsecs
 to be longer than your longest running job.
seconds to finish any job in hand and exit. You should set the value of
Given the configurations from above, Supervisor will give each worker 3600
finish any job currently running then stop picking up new jobs and exit.
----------------Page (151) Break----------------
153
 * * * * forge php /home/forge/laravel.com/artisan queue:restart
0
queue:restart
 command:
To do this, you can configure a CRON job to run every hour and call the
them back for you automatically.
workers every hour to clean the memory knowing that Supervisor will start
With a process manager like Supervisor in place, you can restart your
The solution is easy though, restart the workers more often.
detected by PHP and will cause the server to crash at some point.
Over time, some references will pile up in the server memory that won't be
With that being said, avoiding memory leaks can still be a bit challenging.
server capacities and doing the job pretty well.
Laravel workers are with crunching a very large number of jobs on different
application—and get it to process background jobs. I've seen how powerful
The job of our workers here is running a Laravel application—PHP
debate that believes PHP is very efficient for getting the                                   right   job done.
large scale projects that utilize hundreds of workers, I'm on the side of the
choice for long-running processes. Based on my experience working on
There has been a debate—for a long time—on whether or not PHP is a good
Avoiding Memory Leaks
new jobs and exit once they finish any job in hand.
This command will signal all workers on your machine to stop picking up
php artisan queue:restart
queue:restart
generic                                 command:
----------------Page (152) Break----------------
154
with memory leaks.
Occasionally restarting your workers is a very efficient strategy for dealing
processing it to free any reserved resources.
memory consuming and you want to make sure the worker restarts after
This method can be useful if you know this specific type of job could be
}
    app(    'queue.worker'       )->shouldQuit  =         1;
      // Run the job logic.
{
public    function     handle   ()
handle
Finally, you may signal the worker to exit from within a job                                                   method:
job.
more jobs. The worker will not exit while in the middle of processing a
max-jobs       max-time
 or                   and then decide between exiting or picking up
Notice:     After processing each job, the worker will check if it exceeded
running for an hour.
This worker will automatically exit after processing 1000 jobs or after
php artisan queue:work --max-jobs=                 1000   --max-time=      3600
it should stay up:
time
 options to limit the number of jobs the worker may process or the time
--max-jobs         --max-
If you don't want to use a CRON task, you can use the                                                          and 
Workers will receive that signal and exit after finishing any job in hand.
/etc/crontab                 queue:restart
Adding this to your                                      file will run                                every hour.
----------------Page (153) Break----------------
155
each workday. Similarly, a breakfast restaurant is expected to receive a lot
During rush hour, a carpooling application will experience a burst of traffic
Scaling on a Fixed Schedule
connected to the same database instance.
the database queue connection, we need to make sure both servers are
example; if we have two servers running workers that consume jobs from
connection that communicates with the same queue storage driver. For
We'll also need to make sure all the servers are using the same queue
required number of workers when a new server is added.
We'll need to ensure Supervisor is installed and configured to run the
and add or remove servers based on the scaling configurations we provide.
using; it'll monitor the CPU usage and memory consumption in the cluster
Scaling servers horizontally is managed through the server provider we're
Running on Multiple Servers
3.   Adding/Removing resources to/from a single server.
2.   Starting/Stopping workers on a single server.
1.   Adding/Removing servers to/from the cluster.
Scaling workers can happen in the form of:
we have available.
workers to process jobs at a good rate without consuming all the resources
need to scale our workers constantly to make sure there are enough
efficiently utilized. Other workloads are variable though, in that case, we'll
ensures the queue is constantly emptied and the server resources are
For some workloads, having a fixed number of workers running at all times
Scaling Workers
----------------Page (154) Break----------------
156
11 am:
Now let's configure our CRON jobs to start this group at 7 am and stop it at
supervisorctl update
supervisorctl reread
following commands:
To add the new group to Supervisor's memory, we need to run the
starting and stopping this group.
start automatically when we restart the server, CRON will take care of
orders       notifications                        autostart=false
 and                              queues. We've set                                            so it doesn't
This process group will start 3 worker processes that consume jobs from the
stopwaitsecs=      3600
stdout_logfile=/home/forge/.forge/extra-workers.log
numprocs=    3
user=forge
stopasgroup=      true
autorestart=      true
autostart=     false
process_name=%(program_name)s_%(process_num)                      02 d
queue=orders,notifications
command=php artisan queue:work notifications --
[program:extra-workers]
/etc/supervisor/conf.d/extra-workers.conf
Let's add a                                                                                         file:
a fixed schedule and stop it when the workers are no longer needed.
no longer needed, we can use CRON to start a supervisor process group on
If we know exactly when we need to add more workers and when they are
of orders in the morning.
----------------Page (155) Break----------------
157
scaleDown()         scaleUp()
The                           and                      methods may look like this:
}
    })->everyMinute();
        }
                  return    $this  ->scaleUp();
            if  (Cache::get(      'timer'   ) ==   4) {
        Cache::increment(            'timer'   );
        }
                  return    $this  ->scaleDown();
            if  (Queue::size(       'orders'    ) <   30 ) {
    $schedule->call(          function     ()  {
{
protected     function     schedule    (Schedule $schedule)
have access to the queue connections:
Rather than using CRON, we're going to use the Laravel scheduler so we
size of the server and the number of jobs in the queue.
workers if it's not. The number of workers to add or remove depends on the
jobs in our queue and add more workers if the queue is busy or remove
To scale workers based on workload, we'll need to monitor the number of
Scaling Based on Workload
them running for us.
Between 7 am and 11 am, Supervisor will start 3 worker processes and keep
/etc/crontab
Notice:     CRON is configured by updating the                                                   file.
 11  * * * root supervisorctl stop extra-workers:*
0
 7 * * * root supervisorctl start extra-workers:*
0
----------------Page (156) Break----------------
158
A simpler approach to scaling based on workload can be achieved by
A Simpler Scaling Strategy
checks, and the maximum number of jobs.
adjusting the Supervisor configurations), how often we should run the
Using this approach, we can configure the number of workers to start (by
using the system user that runs the scheduler.
supervisorctl           sudo
Warning:         You need to make sure you can run                                                     with 
extra-workers:*
 Supervisor group.
with the queue having at least 30 pending jobs. In that case, we start the
If the value in the timer is equal to 4, that means 4 minutes have passed
queue and increments a timer if that number is 30 or more.
Queue::size()                                     orders
minute. It uses                                     to find the number of jobs in the 
app/Console/Kernel.php
This scheduled job is added to                                                                and runs every
}
    )->run();
            'sudo supervisorctl start extra-workers:*'
    Process::fromShellCommandline(
    Cache::forget(         'timer'   );
{
public    function     scaleUp   ()
}
    )->run();
            'sudo supervisorctl stop extra-workers:*'
    Process::fromShellCommandline(
    Cache::forget(         'timer'   );
{
public    function     scaleDown    ()
----------------Page (157) Break----------------
159
new extra workers are added, any extra workers still running will exit.
minutes of running even if there are still jobs in the queue. That way before
--max-time=240
Using                                 , this worker is going to automatically exit after 4
                  --max-time=              240
                  --stop-when-               empty
*/ 5 * * * * forge php /home/forge/laravel.com/artisan queue:work
invocations:
resources are limited, we need to tell the workers to exit before the next
the addition of extra workers at all times, then that's fine. However, if your
If you scale your server resources automatically and you know it can handle
may start and that can be resource consuming on your server.
them—didn't exit before the next set of CRON invocations, new workers
However, if your queue is really busy and these workers—or some of
they couldn't find any jobs to process.
--stop-when-empty
using the                                          option, those workers will exit automatically if
/etc/crontab
Adding this to our                                    file will start 3 workers every 5 minutes. By
                  queue:work --stop-when-                    empty
*/ 5 * * * * forge php /home/forge/laravel.com/artisan
                  queue:work --stop-when-                    empty
*/ 5 * * * * forge php /home/forge/laravel.com/artisan
                  queue:work --stop-when-                    empty
*/ 5 * * * * forge php /home/forge/laravel.com/artisan
to exit automatically when there are no more jobs to process:
starting a number of workers every few minutes and instruct these workers
----------------Page (158) Break----------------
160
process:
Instead of starting multiple workers, you only need to start the Horizon
Starting and Monitoring the Horizon Process
Horizon is built to handle.
makes it a very good candidate for dealing with the monitoring challenges
driver. Redis is a high-performance in-memory key-value store, which
At the time of writing this book, Horizon only supports the Redis queue
supports different scaling strategies.
dashboard for displaying live metrics as well as a built-in auto scaler that
To make it easier, Laravel provides a package called                                  Horizon      that has a nice
every hour requires constant monitoring of the system using multiple tools.
application grows. Scaling multiple queues that handle thousands of jobs
Designing an efficient scaling strategy can get very complicated as the
is called Vertical Scaling.
Horizontal Scaling. Increasing/Decreasing resources of a single server
removing workers. Adding/Removing workers (or servers) is called
Notice:     Scaling out means adding more workers, scaling in means
we can scale our workers pool in and out by removing or adding workers.
on workload in the previous section. Using tools like Supervisor and CRON,
We've looked into the challenge of monitoring and scaling workers based
Scaling With Laravel Horizon
----------------Page (159) Break----------------
161
production
Let's configure our                                  environment:
environments
file, you'll see an                                  array.
config
file will be published in your                             directory. At the very bottom of that
horizon.php
When you install Horizon in your application, a                                                       configuration
Basic Horizon Configurations
numprocs
 needs to be configured in the Supervisor configuration file.
Notice:     We only need a single Horizon process to be running. No
/etc/supervisor/conf.d/horizon.conf
 file.
These configurations should be stored in a
stopwaitsecs=      3600
stdout_logfile=/home/forge/.forge/notifications-workers.log
user=forge
stopasgroup=      true
autorestart=      true
autostart=     true
process_name=%(program_name)s
command=php artisan horizon
[program:horizon]
times:
You'll still want to use Supervisor to keep the Horizon process running at all
php artisan horizon
----------------Page (160) Break----------------
162
key:
backoff                                            backoff
configure the                         for all workers to 3 seconds by configuring a 
configuration keys for the horizon supervisor. For example, we can
You can control how the workers are configured by updating the
one process exits, Horizon will start it back again.
Horizon is going to ensure all 10 worker processes are running at all times. If
While Supervisor ensures the Horizon process is running at all times,
                    --tries=              1
                    --timeout=               60
                    --sleep=              3
                    --queue=deployments,notifications
                    --memory=              128
                    --backoff=
0
                    --supervisor=host-tdjk:supervisor                          -1
artisan horizon:work redis --name=                 default
notifications
 queues. These worker processes will look like this:
queue:work                                         deployments
 processes that consume jobs from the                                                    and
When Horizon starts with the given configurations, it's going to start 10
]
    ],
        ],
                  'tries'    =>   1,
                  'processes'      =>   10 ,
                  'balance'     =>   'off'  ,
                  'queue'    => [  'deployments'      ,  'notifications'       ],
                  'connection'       =>   'redis'   ,
            'supervisor-1'        => [
      'production'       => [
'environments'        => [
----------------Page (161) Break----------------
163
with a timeout of 60 seconds.
notifications
other worker processes that consume jobs from the                                                                  queue
deployments
 queue, each has a timeout of 300 seconds. In addition to 3
Here, Horizon will start 7 worker processes that consume jobs from the
]
    ],
        ],
                  // ...
                  'queue'    =>   'notifications'
                  'processes'      =>   3,
                  'timeout'     =>   60 ,
                  // ...
            'notifications'        => [
        ],
                  // ...
                  'queue'    =>   'deployments'
                  'processes'      =>   7,
                  'timeout'     =>   300 ,
                  // ...
            'deployments'       => [
      'production'       => [
'environments'        => [
configurations:
You can also have multiple horizon supervisors running, each with different
]
    ],
        ],
                  // ...
                  'backoff'     =>   3,
                  // ...
            'supervisor-1'        => [
      'production'       => [
'environments'        => [
----------------Page (162) Break----------------
164
notifications
queue and 2 workers for the                                                queue.
processes          5                                 deployments
With                       set to      , Horizon will start 3 workers for the 
]
    ],
        ],
                  'processes'      =>   5,
                  'balance'     =>   'simple'    ,
                  'queue'    => [  'deployments'      ,  'notifications'       ],
            'supervisor-1'        => [
      'production'       => [
'environments'        => [
Horizon will also allocate more workers to the queue with higher priority:
number of processes on the queues the supervisor is configured to run.
notifications                       simple
 queue. Using the                          strategy, Horizon will divide the
deployments
 queue and another 5 processes that consume jobs from the
Now Horizon will start 5 worker processes that consume jobs from the
]
    ],
        ],
                  'tries'    =>   1,
                  'processes'      =>   10 ,
                  'balance'     =>   'simple'    ,
                  'queue'    => [  'deployments'      ,  'notifications'       ],
                  'connection'       =>   'redis'   ,
            'supervisor-1'        => [
      'production'       => [
'environments'        => [
simple             off
Let's configure the scaling strategy to                                     instead of             :
The Simple Scaling Strategy
----------------Page (163) Break----------------
165
higher time-to-clear.
deployments
will still allocate more workers to the                                              queue since it has the
notifications                                  deployments
 queue has more jobs than the                                              queue, Horizon
notifications
time to run while jobs in the                                              queue run instantly, even if the
deployments
time to clear per queue. So if the jobs in the                                                  queue take more
Horizon decides the number of workers to allocate based on the expected
notifications
worker to                                  .
deployments
empty, Horizon will allocate 9 worker processes to                                                         and a single
deployments                                 notifications
If the                         queue is really busy while the                                               queue is
worker process for each queue and a maximum of 10 processes in total.
In the above example configuration, Horizon will have a minimum of 1
min_processes          max_processes
 and                              configuration options.
on how busy each queue is. For that to work, we need to set the
Using this strategy will configure Horizon to start and stop processes based
]
    ],
        ],
                  'max_processes'        =>   10
                  'min_processes'        =>   1,
                  'balance'     =>   'auto'   ,
                  'queue'    => [  'deployments'      ,  'notifications'       ],
            'supervisor-1'        => [
      'production'       => [
'environments'        => [
auto
The most powerful scaling strategy Horizon provides is the                                                 strategy:
The Auto Scaling Strategy
----------------Page (164) Break----------------
166
We can use the same strategy we used with regular workers, signal Horizon
process as well as all the child processes running after it.
process. We need to make sure we free the memory used by the Horizon
Similar to regular worker processes, the Horizon process is a long-living PHP
Avoiding Memory Leaks
v5.0.
Notice:     Controlling the rate of scaling is only possible starting Horizon
will add or remove 3 workers every second while it scales the pool.
balanceMaxShift                      balanceCooldown
With                                  equals to 3 and                                         equals to 1, Horizon
]
    ],
        ],
                  'balanceCooldown'         =>   1
                  'balanceMaxShift'         =>   3,
                  'max_processes'        =>   10 ,
                  'min_processes'        =>   1,
                  'balance'     =>   'auto'   ,
                  'queue'    => [  'deployments'      ,  'notifications'       ],
            'supervisor-1'        => [
      'production'       => [
'environments'        => [
balanceCooldown
 configuration options:
balanceMaxShift
You can control the rate of scaling by adjusting the                                                               and
means it takes 9 seconds to scale the pool from 5 to 8 workers.
By default, Horizon adds or removes a single worker every 3 seconds. That
The Rate of Scaling
----------------Page (165) Break----------------
167
processes or the Horizon process itself.
be enough to free the memory from any leaks coming from the worker
After all workers terminate, the Horizon process itself will exit. That should
workers to terminate after they finish running any job in hand.
horizon:terminate
When the cron runs                                                 , Horizon will send signals to all its
 * * * * forge php /home/forge/laravel.com/artisan horizon:terminate
0
to terminate every hour using CRON:
----------------Page (166) Break----------------
168
to be able to convert a job instance to a string by serializing it:
The queue system can only store jobs in a string form, that means it needs
Failing to Serialize a Job
consistent.
dealing with queues is handling failure in a way that keeps our system state
crashes while in the middle of processing a job. Part of the challenge when
causing errors while the producer is enqueueing jobs, or the worker process
channels they use. For example; the Redis store can experience downtime
Things can go wrong with any of these players or the communication
machines.
up. All three players can live on the same machine or completely different
processes them, and the store keeps messages until a consumer picks them
The producer enqueues messages, the consumer dequeues messages and
3.   The store
2.   The consumer
1.   The producer
A queue system involves 3 main players:
Dealing With Failure
----------------Page (167) Break----------------
169
the job class. Keep the class dependencies simple, just enough to
of 256 KB per message. This limitation has to be put in mind while building
Some queue drivers have a limit for the job size; SQS for example has a limit
the job payload being too large or a networking issue.
could be sending that job to the queue store. Problems may happen due to
If the job was successfully serialized to a string form, the next failure point
Failing to Send a Job
and resolve that object later when the job runs.
light as possible. Instead of storing a complex object, store a reference to it,
It's a good idea to try and keep the properties of a queued job instance as
library.
Illuminate\Queue\SerializableClosure
 which extends the             opis/closure
in your job classes. It also wraps queued closures inside an instance of
Illuminate\Queue\SerializesModels
serializable form when you use the                                                                                          trait
Laravel, for example, takes care of transforming eloquent models into a
dependencies are serializable.
of failure, you need to make sure your job instances along with all their
exception and the job will not be sent to the queue. To eliminate this kind
If PHP fails to serialize the object or encode the array, it's going to throw an
later JSON encoded before being sent to the queue store.
Laravel serializes the job object and puts the result in an array, that array is
return    json_encode($queuedMessage);
];
    ]
            // attempts, timeout, backoff, retryUntil, ...
      'payload'     => [
      'job'   => serialize(       clone   $job),
$queuedMessage = [
----------------Page (168) Break----------------
170
Let's implement a simple client-side dead letter queue:
need to store it somewhere and keep retrying.
the order is made is triggered automatically. If sending the job fails, we
SendOrderToSupplier
again later. On the other hand, a                                                             job that's sent after
UI. If the message sending fails, the user will get an exception and can try
GenerateReport
A                               report is dispatched when the user clicks a button in the
interaction from the end-user.
however, are critical and they must be sent to the queue eventually without
an error and may retry to trigger the action sometime later. Other jobs,
Some jobs are not critical; if dispatching the job fails, the end-user will get
Dead Letter Queue
we'll need a more advanced retry mechanism.
However, if the queue store is taking more than a few seconds to recover,
example, if the SQS service is down and responding with 404 errors.
Retrying immediately is helpful when the failure is temporary. Like for
seconds in between before throwing the exception.
In this example, we will attempt to dispatch the job 2 times and sleep 5
},  5000  );
    GenerateReport::dispatch();
retry(   2,  function    ()  {
retry()
receive them. A simple way to do that is using the                                                helper:
mechanism in place to ensure our jobs aren't lost if the queue store didn't
For networking issues, on the other hand, we need to have a retry
reconstruct the state of the job when it's time for it to run.
----------------Page (169) Break----------------
171
})
    DB::table(       'dead_letter_queue'         )->where(    'id'  , $record->id)->delete();
      // Delete the job once it's successfully dispatched.
    }
            return   ;
            // Keep the job in the dead letter queue to be retried later.
    }    catch   (Throwable $e) {
        );
            unserialize($record->message)
        dispatch(
      try  {
DB::table(     'dead_letter_queue'         )->take(    50 )->each(    function    ($record)     {
database table periodically and re-dispatch any dead letters.
encounter failure while sending it. We can set up a CRON job to check the
dead_letter_queue
Here we store the job in a                                                    database table if we
}
    ]);
            'failed_at'      => now()
            'message'     => serialize(       clone   $job),
    DB::table(       'dead_letter_queue'         )->insert([
}  catch   (Throwable $e) {
    },    5000  );
        dispatch($job)->onQueue(                'high'   );
    retry(     2,  function     ()  use  ($job)    {
try  {
$job =    new  SendOrderToSupplier($order);
keep queued messages that bounced.
dead letter queue is a queue store on the producer end where they
Notice:     A dead letter is an undelivered piece of mail. A client-side
----------------Page (170) Break----------------
172
queue:retry
table. You can also retry a specific job using the                                                   command:
failed_jobs
You can examine these failing jobs by checking the                                                         database
workers will stop retrying it if it hits any of these limits.
expiration date configured, the job will be deleted from the queue and
maximum number of attempts, a maximum number of exceptions, or a job
Each time a job fails, the number of attempts will increment. If you have a
Worker Process Crashing
Server Crashing
Job Timed Out
An exception was thrown
A job may fail to run for multiple reasons:
Failing To Run Jobs
worker automatically if it detects a database connection error.
Notice:     If you're using the database queue driver, Laravel will exit the
cycles.
down the workers until the connection is restored so you don't waste CPU
need to fix the connection issue on the queue store side or completely shut
the workers start throwing exceptions. Based on the situation, you may
If you're using an error tracker like                     Flare   or  Bugsnag      , you'll get alerted when
one second before retrying again.
dequeue jobs, an exception will be reported and the worker will pause for
processing. If the workers started to experience failure when trying to
Once the jobs reach the queue store, workers will start picking them up for
Failing to Retrieve Jobs
----------------Page (171) Break----------------
173
job instance will not start until any running instance finishes.
file is larger than the timeout of your longest-running job. That way a new
retry_after                                        queue.php
 connection configuration inside your                                             configuration
To prevent the fourth scenario from happening, you need to make sure the
running.
new instance of the job was started while the last attempt is still
retry_after
4.   The                           configuration value is less than the job timeout that a
attempt.
3.   The job was released back to the queue while running the last
2.   The worker/server crashed in the middle of the last attempt of a job.
1.   The job has timed out while running the last attempt.
If you see this exception, it means one of four things happened:
previously timed out.
Job has been attempted too many                 times   or run too long. The job may have
that looks like this:
thrown and caused each job to fail. However, you may see an exception
failed_jobs
While checking the                                    table, you can see the exception that was
php artisan queue:retry all
Or retry all jobs:
php artisan queue:retry {jobId}
----------------Page (172) Break----------------
174
and retrieving jobs. Also since the data lives in the server memory, reading
The single-threaded nature of Redis makes it a very handy tool for storing
there's no way both workers will end up getting the same message.
two workers tried to dequeue messages from a queue at the same time,
single command from a single client can be executed at any given time. If
Command execution happens, mostly, in a single thread. This means only a
LPOP invoices
// Pop a message from the invoices queue
RPUSH invoices        "Send Invoice #1"
// Push a message to the invoices queue
with it occurs in the form of commands:
Redis is a high-performance in-memory key-value store, communication
The Redis Queue Driver
them. However, let's explore all the options.
been dealing with databases for some time now and feel comfortable using
The database driver is the easiest to set up and maintain since we've all
you can install the driver and keep it reliably running.
In most cases, deciding on which queue driver to use depends on how easy
4.   Beanstalkd
3.   SQS
2.   Database
1.   Redis
Laravel includes built-in support for four queue storage drivers:
Choosing The Right Queue Driver
----------------Page (173) Break----------------
175
while making the decision:
However, there are several issues with SQS that you need to have in mind
AWS promises to handle all this for you.
be super fast. You also won't have to worry about persistence or recovery.
hosted in AWS, communication between the application and SQS is going to
SQS is a managed queue store in the AWS cloud. If your application is
The SQS Queue Driver
and you need a faster store.
database driver until you get the notion that your queue traffic is increasing
Switching to a different driver is easy, so I suggest you start with the
expecting very high queue traffic to your application on day one.
In my opinion, the database driver should be the go-to driver if you are not
driver gives us high visibility and it's easy to install.
jobs
the            table at any time and check all the pending jobs. The database
We all know how to work with databases. Using a GUI tool, we can inspect
The Database Queue Driver
book.
Notice:     A more detailed            guide    on dealing with Redis is included in this
possible so they don't remain in memory for too long.
Also, make sure there are enough workers running to process jobs as fast as
jobs is as small as possible so they don't eat the entire memory available.
the server memory. It's important that you ensure the payload size of your
When using the Redis driver, you should know that your jobs are stored in
and writing operations happen very fast.
----------------Page (174) Break----------------
176
dispatch a fresh one.
the queue for more than 12 hours, you will have to delete the message and
moment SQS receives the job. If you need to keep releasing the job back to
The maximum time you can keep a job in the queue is 12 hours from the
be either deleted or released back to the queue to be retried again.
reserved when a worker picks it up. After the worker runs the job, it should
This value represents the number of seconds SQS will mark the job as
configure the "Default Visibility Timeout" of the queue.
queue.php
 configuration file. You'll need to go to the AWS console and
retry_after
Another thing with SQS is that you cannot set a                                                        value in your
queue driver, not just SQS.
Notice:     Designing idempotent jobs is a good practice while using any
each job to make sure we still need to run the job.
You can achieve idempotence by checking certain conditions before running
Idempotent jobs can run multiple times without any negative side effects.
be idempotent.
are certain jobs that must only run once, you need to design those jobs to
harm in sending a user 2 welcome emails, for example. However, if there
In most jobs, it's not disastrous to have the job running multiple times. No
be a bit tricky.
manageable. However, dealing with the at-least-once delivery limitation can
Dealing with the payload size limit and the delay/backoff limit is
4.   SQS doesn't guarantee your jobs will be dequeued only once.
3.   The maximum life span of a job is 12 hours.
2.   The maximum delay you can use is 15 minutes.
1.   The maximum job payload size is 256 KB.
----------------Page (175) Break----------------
177
3.   Start new workers to process jobs from the new connection.
2.   Update your code to push new jobs to that connection.
file for the new driver.
1.   Configure a new queue connection in your queue.php configuration
To switch between queue drivers, you need to follow the following steps:
Switching Between Drivers
in a separate process in a completely different context.
case while in production, you need to be aware that your jobs will run
& the session will be available while the job is running. That's                                      not   the
sync
Notice:     If you use the                  driver for development, the request object
your application in the development/local environment.
This driver can be useful when you're running unit tests or while working on
SendInvoice
 job will run immediately within the existing PHP process.
In this example, you don't need to have any workers running as the
SendInvoice::dispatch($order)->onQueue(                   'sync'   );
it immediately:
sync
The             driver is a special kind that stores the job in memory and processes
The Sync Queue Driver
had to use Beanstalkd so I will skip it in this book.
With the presence of Redis, database, and SQS support in Laravel, I never
The Beanstalkd Queue Driver
----------------Page (176) Break----------------
178
your queue store on a third server.
server, use Supervisor to run your workers on another, and install and run
multiple servers at the same time. You can direct your HTTP traffic to one
Using a service like           Laravel Envoyer          , you can deploy your application to
want to start using multiple servers for each service.
a lot of sense for a low traffic application. For high traffic ones, you may
Having the application, workers, and queue store on the same server makes
Storing Jobs On a Different Server
adding more workers that process jobs from the new connection.
When all queues are empty, you can stop the old workers to make room for
Queue::connection(         'database'     )->size(    'invoices'     )
queue:
Queue:size()
Finally, you can use                                     to find the number of pending jobs in each
php artisan queue:work redis --queue=invoices --timeout=                            30
users don't experience too much delay:
redis
Then start a few workers to process jobs from the                                              connection so end-
NewJob::dispatch()->onConnection(                'redis'   );
redis
 connection:
redis
 connection. You need to update your code to push new jobs on the
database
For example, if you're switching from the                                             queue connection to the
connection and then stop those workers.
4.   Wait until old workers finish processing all jobs still stored in the old
----------------Page (177) Break----------------
179
different server.
you can push jobs from one server and process them on a completely
credentials for your queue connection in all instances of your application,
queue.php        .env
Once you configure the                                    and            files to use the correct
on a CPU-optimized instance.
queue store on a memory-optimized instance while running your workers
server is supposed to do. For example, you might want to host your Redis
This allows you to fine-tune each server separately based on what the
----------------Page (178) Break----------------
180
Memory is volatile. If the server restarts while there are jobs in your
Persisting Jobs to Disk
there's enough room for new jobs to come in.
to run out of memory. So always ensure your jobs are not piling up and
80%, for example, dispatching a large batch of jobs may cause your server
to free the memory allocated. If you have your memory usage constantly at
Another thing you can do is to ensure the rate of job processing is enough
Laravel will take care of that for you.
Illuminate\Queue\SerializesModels
runs. Or, add the                                                                              trait to your job and
to the job instead and retrieve the model from the database when the job
If you have to pass an Eloquent Model to a job, you can pass the model ID
objects.
integers, booleans, and small value objects instead of large complex PHP
Try to keep all the job class properties as simple as possible; use strings,
possible.
2.   Ensure there are enough workers running to process jobs as fast as
1.   Ensure the size of a job payload is as small as possible.
To keep memory usage under control, you need to work on two things:
Keeping Memory Usage Under Control
your queues use so you don't end up paying too much.
memory isn't cheap, you need to be careful with the amount of memory
Being an in-memory key-value store gives Redis a speed edge. However,
Dealing With Redis
----------------Page (179) Break----------------
181
store jobs from multiple applications.
or a session store for example. You can also use the same Redis instance to
You can use Redis for so many applications besides queues; as a cache store
Sharing the Same Redis Instance
ways to persist or replicate queue data.
ensuring jobs are processed as fast as possible instead of trying to focus on
However, as mentioned in the previous section, I believe the goal should be
This will minimize the chances of losing jobs due to an instance that crashes.
promote a replica to become the leader in case the leader instance crashes.
You can use this model to push/read jobs to/from the leader instance and
instance.
number of read-only Redis instances to replicate data of a single leader
Redis comes with             built-in replication features               . You can configure any
Redis Replication
fast to the end-user.
losing too many jobs if the server fails, and also your application will appear
processed as fast as possible, you get the benefit of not worrying about
necessary in case of queues. If you run enough workers to ensure jobs are
Persisting to disk comes with some latency that, in my opinion, is not
Guide    .
Redis memory. You can read more on the persistence options in the                                                  Redis
If the server is restarted, it can use the data written to disk to recover the
append-only fashion.
writing to disk on fixed intervals or logging all incoming commands in an
If you want, you can configure Redis to persist data on disk, either by
queues, those jobs will be lost.
----------------Page (180) Break----------------
182
application that uses it.
fit and ensure 100% of the Redis thread on each instance is dedicated to the
redis instances. That way you can configure each instance however you see
The alternative to using separate databases is running completely different
read/write traffic, this will affect all other databases as well.
data from/to all the databases. If one of the databases experience high
However, remember that Redis’s single thread will be used to read/write
database without affecting the data stored in other databases.
FLUSHDB
Using multiple databases allows you to run the                                               command on each
1 for the cache of application A, database 2 for queues of application B, ...
For example, you can keep database 0 for queues of application A, database
recommend that you dedicate a single Redis database for every application.
If you must use the same Redis instance for multiple applications, I
----------------Page (181) Break----------------
183
number.
concurrency slots and invoke your function to process jobs based on that
The Lambda-SQS integration will automatically check if there are free
up to that limit.
parallel at any given time. AWS will start new containers to handle your jobs
queue-concurrency:10
Having                                              means only 10 jobs will be processed in
            queue-timeout:        300
            queue-memory:       1024
            queue-concurrency:          10
      production:
environments:
name:   laravel-queues-in-action
id:  1
vapor.yml
function from inside the                                   configuration file:
control the maximum concurrency, timeout, and maximum memory for that
Vapor creates a dedicated serverless function for handling queues, you can
Configuring Your Queues
number of tries.
jobs you want to process in parallel, the default timeout, and the default
SQS for each job you send to the queue. You can configure the number of
Instead of running workers, your application will receive invocations from
overhead.
running serverless gives you maximum scaling powers with very little
AWS Lambda. Unlike running queues on traditional hosting services,
Laravel Vapor          is a serverless deployment platform for Laravel powered by
Serverless Queues on Vapor
----------------Page (182) Break----------------
184
When Vapor first invokes your lambda; AWS starts a fresh container,
Containers and Cold Starts
900 seconds
Notice:     The maximum timeout is                                          .
running.
ensures a job will not be invoked while another instance of this job is still
VisibilityTimeout
 to have extra 10 seconds on top of the timeout. This
To prevent duplicate jobs, Vapor configures the SQS queue's
job must run within those 5 minutes or the container will be terminated.
300 seconds
Here we have also have a timeout of                                                  per invocation. Any given
3008mb
.
128MB
Notice:     The minimum memory limit can be                                       and the maximum is
250 jobs.
jobs. To avoid memory leaks, Vapor will restart a container after processing
per container, keep it in memory, and reuse that instance to run incoming
processed by our lambda. Vapor will initialize the Laravel application once,
1024mb
Also in the example above, we have a memory limit of                                                    for each job
so we give enough room for other functions to run concurrently.
region, which means we need to be careful while configuring that number
region. This limit includes all lambda functions your account has in a single
The default concurrency limit on AWS is 1000 slots of concurrency per
jobs from your queue.
Notice:     This is equivalent to running 10 workers that dequeue and run
----------------Page (183) Break----------------
185
having networking issues.
request so you don't have to wait too long in case the external service is
much you can do about it except setting a reasonable timeout for the
just sitting there and waiting for a Guzzle request to finish. There's not
Remember that you pay for the execution time of your function, even if it's
special queue and push your heavy jobs to that queue.
environment with higher memory configurations that consumes jobs from a
invocation of one resourceful lambda. In that case, you can create a new
invocations of a small lambda will cost you more than running a single
This works in most of the cases. However, in some cases, running multiple
multiple jobs and Vapor will invoke the lambda once per job.
single lambda that requires a lot of resources, you dispatch a chain with
splitting the heavy work into multiple jobs, so instead of running it inside a
queue lambda with high memory all the time. Instead, you should consider
another job requires 3GB of memory, it doesn't make sense to run the
If you have a queued job that only requires 128MB of memory to run, while
Optimizing the Running Costs
job being processed or the container being booted up.
You only pay for the number of milliseconds of work, this work could be a
will stay alive to process more jobs up to 250 jobs.
jobs ready for processing, Lambda will start 10 containers. These containers
queue-concurrency
If you have your                                             set to 10 and you happen to have 10
seconds before your project code even runs. This is called "Cold Start".
some work and depending on the size of your project it could take a few
downloads your code, and initializes the layers needed to run it. This is quite
----------------Page (184) Break----------------
186
You can also configure a job to be retried a certain number of times:
php artisan queue:work --tries=               3
queue:work
 command:
--tries
You can change that default value by using the                                               option of the
environment.
allow your jobs to be retried multiple times in your production
job will fail fast so you can identify and fix the issue. However, you'll need to
is a reasonable default for local development and staging environments, the
By default, Laravel configures a worker to attempt each job only once. This
failure even if the job did successfully run.
failure even if the job didn't run, also an attempt can be considered as a
The list above tells us two things; a job attempt may be considered as a
issues.
The worker fails to mark the job as processed due to networking
An unhandled exception was thrown from inside the job.
The job timeouts.
The worker crashes while unserializing the payload.
issue.
Your worker fails to download the job payload due to a networking
Let's take a look at what may cause an attempt to be considered a failure:
attempted multiple times before you consider it a failure.
an attempt. For that reason, you may want to allow your jobs to be
counts it as an attempt. Even if the job didn't run at all, it's still considered
When one of your workers picks up a certain job from the queue, Laravel
Managing Job Attempts
----------------Page (185) Break----------------
187
delay retrying the job a different number of seconds after each attempt:
You can also configure an exponential backoff to instruct the worker to
}
    }
            return    30 ;
      {
      public    function     backoff   ()
      // OR
      public    $backoff =       30 ;
      public    $tries =      10 ;
class   SendInvoice      implements      ShouldQueue     {
                       --backoff=                30
php artisan queue:work --tries=               3
method:
$backoff                                              backoff()
adding a                       public property in your job class, or adding a 
--backoff
seconds/minutes. This can be done by using the                                                     worker option,
However, sometimes you may want to delay running a retry for a few
retried immediately.
job or a timeout, the worker will send that job back to the queue to be
handle()
If a job fails due to an exception coming from the                                                 method of the
Retrying Due to a Processing Failure
}
      public    $tries =      10 ;
class   SendInvoice      implements      ShouldQueue     {
----------------Page (186) Break----------------
188
worker is still processing a previous attempt.
job to prevent the job from becoming available again while another
retry_after
Warning:         Make sure                               is longer than your longest-running
pick again for another attempt.
configured number of seconds, the job will become available for workers to
The timer starts when a worker picks up a job from the queue. After the
configuration of the connection.
retry_after
it back to the active queue automatically based on the 
In that case, the job may be retried again after the queue manager releases
backoff.
attempt will be counted but the worker will not be able to configure a
After a failure, if the worker fails to communicate with the queue store, an
Retrying Due to a Worker Failure
then 5 minutes for each retry starting the 3rd attempt.
Here, the retry will be delayed 30 seconds the first time, then 90 seconds,
}
    }
            return    [ 30 ,  90 ,  300 ];
      {
      public    function     backoff   ()
      public    $backoff = [      30 ,  90 ,  300 ];
class   SendInvoice      implements      ShouldQueue     {
                       --backoff=                30 ,90 ,300
php artisan queue:work --tries=               3
----------------Page (187) Break----------------
189
the job doesn't keep popping up in your queue and keeping it busy.
number of tries, you should consider setting a reasonable backoff so
Warning:         If you configure a long job expiration with an unlimited
}
      return    now()->addDays(        5);
{
public    function     retryUntil     ()
retryUntil
You can also return a DateTime from within the                                                      method:
$tries = 0
times by setting                              .
Notice:     You can allow the job to retry for an unlimited number of
AM GMT.
This job will be attempted 10 times or until Thursday, July 30, 2020, 6:59:03
}
    }
            return    1596092343     ;
      {
      public    function     retryUntil     ()
      public    $retryUntil =        1596092343     ;
      public    $tries =      10 ;
class   SendInvoice      implements      ShouldQueue     {
property on the job class:
retryUntil()                  $retryUntil
of time. In that case, you can use a                                              method or a 
Sometimes you may want to keep retrying a failed job for a specific amount
Retrying for a Period of Time
----------------Page (188) Break----------------
190
}
    }
            // ...
        Redis::funnel(           'invoices'     )
      {
      public    function     handle   ()
      public    $maxExceptions =          2;
      public    $tries =      10 ;
class   SendInvoice      implements      ShouldQueue     {
$maxExceptions
timeout. In that case, you can use the                                                     property:
issue with the invoicing service that causes the job to throw an exception or
However, you may not want this job to be attempted 10 times if there's an
limiter. After 10 attempts, it'll be marked as failed.
This job will be released back to the queue if it was throttled by the rate
}
    }
        });
                  return    $this  ->release();
        },      function     ()  {
                  // ...
        ->then(       function     ()  {
        ->limit(        5)
        Redis::funnel(           'invoices'     )
      {
      public    function     handle   ()
      public    $tries =      10 ;
class   SendInvoice      implements      ShouldQueue     {
it as an attempt:
When you manually release the job back to the queue, Laravel will consider
Dealing With Exceptions and timeouts
----------------Page (189) Break----------------
191
equals zero.
$maxExceptions                           $tries           $tries
Notice:                                must to be less than                          . Unless 
times.
exception being thrown or a timeout. Otherwise, it'll be attempted 10
This job now may be attempted for only 2 times if it fails due to an
----------------Page (190) Break----------------
192
composer, php-fpm will be restarted, migrations will run, and finally, the
Here the new code will be pulled from git, dependencies will be installed by
$FORGE_PHP      artisan queue:restart
$FORGE_PHP      artisan migrate --force
9>/tmp/fpmlock
      echo   'Restarting FPM...'         ; sudo -S service          $FORGE_PHP_FPM        reload )
( flock -w 10 9 ||          exit   1
autoloader
$FORGE_COMPOSER        install --no-interaction --prefer-dist --optimize-
git pull origin master
cd  /home/forge/mysite.com
may use:
If you're using Laravel Forge, here's a typical deployment script that you
exit after finishing any job in hand. This is called "graceful termination".
This command will send a signal to all running workers instructing them to
php artisan queue:restart
command after pulling the new changes:
When writing your deployment script, you need to run the following
Restarting Workers Through The CLI
down and restarted in order for the changes to be reflected.
the changes. Since workers are long-living processes, they must be shut
configurations, workers running on your servers need to be informed about
When you deploy your application with new code or different
Handling Queues on Deployments
----------------Page (191) Break----------------
193
timeout
1.   Your Horizon supervisors'                                 value is greater than the number of
sure of the following:
But in order to ensure your jobs won't be interrupted, you need to make
php artisan horizon:terminate
command:
master supervisor to terminate all worker processes by using the following
Similar to restarting regular worker processes, you can signal Horizon's
Restarting Horizon
Notice:     A more detailed            guide    on configuring Supervisor is included.
supervisorctl restart group-name:*
supervisorctl
 command-line tool to restart them:
If you have the worker processes managed by Supervisor, you can use the
Restarting Workers Through Supervisor
queue:restart
“Activate New Release” action and run the                                                        command.
If you're using Envoyer, then you need to add a deployment hook after the
processes will be running the new code.
workers will exit and be started again by Supervisor. The new worker
code while the workers are still running on older code. Eventually, those
php-fpm
After                   is restarted, your application visitors will start using the new
queue restart signal will be sent.
----------------Page (192) Break----------------
194
all workers are shutdown:
deployment script. This command will block the execution of the script until
supervisorctl stop
To signal the workers to exit, you'll need to use                                                                   in your
your deployment.
and then wait for them. Only when all workers exit gracefully you can start
To prevent this from happening, you'll need to signal the workers to exit
the new database schema!
middle of running their last job due to those changes; old code working with
database schema, workers that are still using the old code may fail in the
If you are deploying new code along with migrations that'll change the
exiting.
restart right away; they'll wait for a job in hand to be processed before
When you send a restart signal to the workers, some of them may not
Dealing With Migrations
won't force-terminate after the timeout value passes.
Horizon supervisors will also wait for the longest job to finish running and
stopwaitsecs
to terminate and won't force-terminate it after                                                         passes.
With this correctly configured, Supervisor will wait for the Horizon process
number of seconds consumed by the longest-running job.
stopwaitsecs
process, make sure the value of                                                is greater than the
3.   If you're using the Supervisor process manager to monitor the Horizon
Horizon supervisor.
timeout
2.   Your job-specific                          is shorter than the timeout value of the
seconds consumed by the longest-running job.
----------------Page (193) Break----------------
195
your code deploys.
supervisorctl start
execute, start the deployment, and finally run                                                                     after
supervisorctl stop
You can also manually run                                                       , wait for the command to
and cause workers running on old code to start throwing exceptions.
when you know you're deploying a migration that will change the schema
supervisorctl stop
 in your deployment script by default. Only include it
that change the schema. So, I recommend that you don't include
You don't want to stop the workers in this way if you don't have migrations
job is being processed.
execute depending on how many workers you have and if any long-running
supervisorctl stop
However, you should know that                                                              may take time to
as normal; migrations will run, and finally, the workers will be started again.
any jobs in hand. After all workers exit, the deployment script will continue
Now, your workers will be signaled by Supervisor to stop after processing
supervisorctl                   sudo
the                              command as                    .
Warning:         Make sure the system user running the deployment can run
sudo supervisorctl start group-name:*
$FORGE_PHP      artisan migrate --force
# ...
cd  /home/forge/mysite.com
sudo supervisorctl stop group-name:*
----------------Page (194) Break----------------
196
commits may have been sent to the site repository.
handle
the                method of the job. However, by the time the job runs, new
In this example job, we could have extracted the last commit hash inside
}
    }
            $this  ->commitHash = $commitHash;
            $this  ->site = $side;
      {
      public    function     __construct     (Site $site, string $commitHash)
{
class   DeployProject       implements      ShouldQueue
);
    $site, $site->lastCommitHash()
DeployProject::dispatch(
everything they need to run without relying on any external system state:
need to make sure our jobs are self-contained; meaning they have
dispatched and the time it was picked up by a worker to be processed, we
Since the state of the system may change between the time the job was
hours.
may run instantly after being sent to the queue, and it may run after a few
There's no way we can know for sure when a queued job is going to run. It
Making Jobs Self-contained
In this chapter, we're going to look into designing reliable jobs.
machines, and they may run in parallel.
unserialized, and finally executed. They may run multiple times, on multiple
Queued jobs are PHP objects that get serialized, persisted, transferred,
Designing Reliable Queued Jobs
----------------Page (195) Break----------------
197
simple PHP object that has simple properties:
booleans, arrays, and the like. Or if you must pass an object, it has to be a
Your job class properties should be simple datatypes; strings, integers,
to be stored and will take more time to move to/from the queue store.
resources while being serialized/unserialized, it will also occupy more space
A job object that has very complex dependencies will consume a lot of
to be executed.
store, transferred over the network, and then converted back to an object
Job objects are going to be serialized, JSON encoded, sent to the queue
Making Jobs Simple
not.
will rely on and decide if you want this data to be independent of time or
While designing your jobs, take a look at every piece of information the job
button.
then changed it to blue. They'd expect the deployment to give them a green
If the user changed the color of the "Log In" button to green, deployed, and
deployment.
deploys the last commit that was sent when the user manually triggered the
the last commit when the job runs would have made sense. But this job
If the purpose of this job was to deploy the latest commit, then extracting
----------------Page (196) Break----------------
198
SerializesModels
Another thing we should do here is use the                                                              trait:
resolving the cache singleton will be an easy task without much overhead.
Since a worker runs all jobs using a single instance of the application,
}
    }
        )->get(...);
            \Illuminate\Contracts\Cache\Factory::class
        app(
      {
      public    function     handle   ()
    }
            $this  ->report = $report;
      {
      public    function     __construct     (Report $report)
{
class   GenerateReport        implements      ShouldQueue
the cache manager instead of passing it to the job:
Instead, we can rely on Laravel's service container to resolve an instance of
payload and transferring it to/from the store will be I/O-intensive.
serializing/unserializing these objects will be CPU-intensive, and storing the
Report
and the                    eloquent model. These two objects are really complex ones,
GenerateReport
This                               job has two dependencies; Laravel's cache manager,
}
    }
            $this  ->report = $report;
            $this  ->cache = $cache;
      {
      public    function     __construct     (Factory $cache, Report $report)
{
class   GenerateReport        implements      ShouldQueue
use  Illuminate     \Contracts    \Cache  \Factory   ;
----------------Page (197) Break----------------
199
Let's take a look at this closure:
4.   Job Chains.
3.   Queued closure "use" variables.
2.   Queued closure body.
1.   Job class properties.
Here are the things that affect the payload size of a job:
reference to the job instead.
chunk of data to the job, consider storing it somewhere and pass a
Try to make your job payload as light as possible. If you have to pass a big
may add if it's too big to move fast on the network.
job. In addition to these considerations, there's also the latency your job
memory. Or if you're using SQS, there's a payload size limit of 256 KB per
When storing a job in Redis, it will occupy part of the Redis instance
Making Jobs Light
object. Workers will retrieve the original model later when the job runs.
While serializing this job, Eloquent models will be converted to a simple PHP
}
    }
            $this  ->report = $report;
      {
      public    function     __construct     (Report $report)
      use  SerializesModels        ;
{
class   GenerateReport        implements      ShouldQueue
use  Illuminate     \Queue  \SerializesModels        ;
----------------Page (198) Break----------------
200
payload of the first job in chain:
As for chains, the payload of all jobs in a chain will be stored inside the
of code, consider converting the job to an object form instead.
If you notice your queued closure body is becoming bigger than a few lines
job payload.
objects or a large blob of data, you should know that it'll be stored in the
identifier automatically for you. But if you need to pass any complex PHP
As you can see, Laravel takes care of converting an Eloquent model to an
elations\";a:0:{}s:10:\"connection\";N;}}s:8:\"
lIdentifier\":4:{s:5:\"class\";s:8:\"App\\Invoice\";s:2:\"id\";N;s:9:\"r
"use\";a:1:{s:6:\"invoice\";O:45:\"Illuminate\\Contracts\\Database\\Mode
Variables passed to the closure are also included in the payload:
altered while in-store.
validate the signature while unserializing the job to make sure it wasn't
It'll also sign the serialization string using your application's key so it can
// closure body here...\n        }\"
"function\";s:65:\"function () use (                  $invoice    ) {\n
This library reads the body of the closure and stores it as a string:
To serialize this closure for storage, Laravel uses the                                 opis/closure          library.
});
      // closure body here...
dispatch(    function     ()  use  ($invoice)      {
$invoice = Invoice::find();
----------------Page (199) Break----------------
201
negative side effects.
An idempotent job is a job that may run several times without having any
Making Jobs Idempotent
}
    ];
        ...
        ),
                  new  MigrateDatabase($message)
            $this  ->serializeJob(
        ),
                  new  AddDatabaseUser($message)
            $this  ->serializeJob(
      $this  ->chained = [
{
public    function     handle
inside the last job:
starting the chain with a few jobs, and add more jobs to the chain from
If a chain is too long that the payload size will get out of control, consider
chained
a property named                            .
CreateDatabase                                        EnsureANetworkExists
 will be stored inside the payload of                                                                as
EnsureNetworkHasInternetAccess
Here, for example, the payload of                                                                                    and
)->dispatch();
      new  CreateDatabase()
      new  EnsureNetworkHasInternetAccess(),
      new  EnsureANetworkExists(),
Bus::chain(
----------------Page (200) Break----------------
202
certain jobs.
You may also use             funnelling        to limit the number of concurrent executions of
system.
if concurrency will have negative side effects on the overall state of your
You may use cache locks to prevent multiple jobs from running concurrently
resource.
lead to race conditions when they try to read/write from/to a single
Keep in mind that multiple jobs can be running at the same time, which may
Make Jobs Parallelizable
one refund will be sent.
before attempting to refund it. That way, if the job ran multiple times, only
In this example job, we first check if the invoice was refunded already
}
      $this  ->invoice->refund();
    }
            return    $this  ->delete();
      if  ( $this  ->invoice->refunded) {
{
public    function     handle   ()
----------------Page (201) Break----------------
203
of queueing it since we're already inside a background process:
job and want to run another job, you can run that job immediately instead
instead of sending it to the queue. If, for example, you're inside a queued
In some cases, you may find it more convenient to run a job immediately
Dispatching a Job Immediately
delay processing this job for 5 seconds.
5
 in your job class, the bus is going to instruct the Queue component to
$delay =
job instance to send the job to the queue. For example, if you set 
queue   connection          delay
The Bus is going to use the                            ,                    , and               properties from the
);
      new  SendInvoice($order)
Bus::dispatchToQueue(
use  Illuminate     \Support   \Facades   \Bus ;
Bus
Using the               facade, we can dispatch a single job to the queue:
Dispatching a Job to The Queue
immediately instead of sending it to the queue.
job, a chain of jobs, or a batch of jobs. We can also use it to run a job
Laravel. It introduces multiple methods that allow us to dispatch a single
The command bus is the primary way of dispatching jobs to the queues in
The Command Bus
----------------Page (202) Break----------------
204
}
    }
            return    response(     'OK!'  );
        Bus::dispatchAfterResponse(                 new  ReleaseLocks());
            // ...
      {
      public    function     store  ()
class   OrderController       {
connection with the browser:
keeping the PHP process alive—to run the tasks—after closing the
You can run such tasks after sending the response to the user. It works by
simple and short that putting it in a queue might be an overkill.
done, you'd dispatch a queued job. However, sometimes that task is really
Normally, if you want to run a task and don't want the user to wait until it's
Dispatching a Job After Response
RestartNginx
 job will be invoked immediately.
failed_jobs                                 handle()
 table if it fails. Otherwise, the                                method of the
driver so all the queue events are fired and the job is stored in the
Queueable                                                 sync
and                       traits, the Bus is going to dispatch this job to the                                      queue
RestartNginx                       InteractsWithQueue
In the example, if the                                      instance uses the 
}
    }
        Bus::dispatchNow(            new  RestartNginx());
            // Deployment logic...
      {
      public    function     handle   ()
class   DeployProject       implements      ShouldQueue     {
----------------Page (203) Break----------------
205
to run:
You may also specify a closure that'll be invoked if any of the chain jobs fail
->dispatch();
->onConnection(       'sqs'  )
->onQueue(     'deployments'      )
])
      // ...
Bus::chain([
connection:
You can configure the Bus to send the chain to a specific queue on a specific
RunTests
not run unless the                             job runs successfully.
Deploy
Notice:     Jobs in a chain run one after another. Here, the                                             job will
])->dispatch();
      new  Deploy
      new  RunTests,
      new  DownloadRepo,
Bus::chain([
chain
To dispatch a chain of jobs, you may use the                                        method:
Dispatching a Chain
running tasks, dispatching to the queue is recommended.
Warning:         This is only a good idea if the task is really short. For long
----------------Page (204) Break----------------
206
allowFailures()
You can change this behavior by using the                                                             method:
By default, the entire batch will be marked as failed if any of the jobs fail.
->dispatch();
->onConnection(       'sqs'  )
->onQueue(     'deployments'      )
])
      // ...
Bus::batch([
specific connection:
Similar to chaining, you can also send the batch to a specific queue on a
->dispatch();
])
      // ...
Bus::batch([
batch
To dispatch a batch of jobs, you may use the                                         method:
Dispatching a Batch
->dispatch();
})
      // Mark the deployment as failed
->catch(    function     ()  {
])
      // ...
Bus::chain([
----------------Page (205) Break----------------
207
You can also use the helper to run jobs after response:
sync
by invoking the handle method directly or using the                                             queue driver.
helper will send it to the queue. Otherwise, it's going to run it immediately
SendInvoice                        ShouldQueue
Here, if the                             job implements the                                      interface, the
);
      new  SendInvoice($order)
dispatch(
run it immediately, or run it after response.
dispatch()
The                         helper method can be used to dispatch a job to the queue,
Using the dispatch() Helper
->dispatch();
})
      // All jobs have run! Some may have failed.
->finally(     function     ()  {
})
      // All jobs have successfully run!
->then(   function     ()  {
})
      // A batch job has failed!
->catch(    function     ()  {
])
      // ...
Bus::batch([
You can also assign multiple closures to run in different situations:
->dispatch();
->allowFailures()
])
      // ...
Bus::batch([
----------------Page (206) Break----------------
208
Bus::dispatch()
the                                  method will be called.
OrderController::store()
 method's scope is terminating, and that's when
return
 statement and before the response is sent. At this point, the
SendInvoice
In this example, dispatching the                                           job will happen after the
}
    }
            return    response(     'OK!'  );
        ]);
                  'status'     =>   'fulfilled'
        $order->update([
        dispatch(        new  SendInvoice($order));
            // ...
      {
      public    function     store  ()
class   OrderController       {
call goes out of context:
actual work of dispatching the job using the Bus happens when the method
dispatch()
One thing you should know about the                                                  helper method is that the
->delay(    20 );
->onConnection(       'orders'    )
->onQueue(     'invoices'     )
)
      new  SendInvoice($order)
dispatch(
Finally, you may set the queue, connection, or a delay:
->afterResponse();
)
      new  SendInvoice($order)
dispatch(
----------------Page (207) Break----------------
209
dispatching happens when the method call goes out of context.
dispatch()
It works similar to the                                   global helper; the actual work of
SendInvoice::dispatch($order);
dispatch()
one of these methods is                                      :
Dispatchable
The                             trait used in a job class contains several static methods,
Using the dispatch() Static Method
}
        ->dispatch(         $this  ->job);
    app(\Illuminate\Contracts\Bus\Dispatcher::class)
{
public    function     __destruct     ()
__destruct()
Here's how the                                    method looks like:
destructed.
magic method to execute the actual dispatching while the object is being
Illuminate\Foundation\Bus\PendingDispatch                                   __destruct()
, which uses the 
dispatch()
The reason is that                                returns an instance of
----------------Page (208) Break----------------
210
configurations, and Horizon configurations.
worker-level configurations, job-level configurations, connection
In this part, you'll find a reference to all queue configurations. Including
Reference
----------------Page (209) Break----------------
211
You can also use the name to customize which queues the workers must
process when investigating the running processes on your machine.
Giving your workers a name makes it easier for you to identify each worker
php artisan queue:work --name=notifications
name
each queue based on the order in the list.
process jobs from a different queue. You can also configure the priority of
--queue
Using the                       command option, you can configure each worker to
config/queue.php
configurations in                                           .
Workers process jobs from the default queue specified in the connection's
php artisan queue:work --queue=list,of,queues
queue
config/queue.php
Connections are configured in                                                      .
argument instructs the worker to use a different connection.
QUEUE_CONNECTION                                      connection
 environment variable. Using the                                           command
By default, workers are going to process jobs from the connection set by the
php artisan queue:work redis
connection
Worker Configurations
----------------Page (210) Break----------------
212
assigned to it.
This option instructs the worker to exit once it finishes all jobs in the queues
php artisan queue:work --stop-when-empty
stop-when-empty
bootstrapped for each job.
worker processes since an application instance will need to be
Warning:         Using this option increases the CPU consumption of your
to run jobs in a fresh state or clear the memory.
then exit. This can be useful if you need to restart the worker after each job
--once
Using the                     option instructs the worker to process a single job and
php artisan queue:work --once
once
});
    }
        }
                  return    $job;
            if  (! is_null($job = $pop($queue))) {
      foreach    ($queues      as  $queue) {
        : [     'push-notifications'          ,  'sms'  ,  'mail'   ,  'webhooks'     ];
        ? [     'mail'   ,  'webhooks'     ]
    $queues = time()->atNight()
Worker::popUsing(        'notifications'       ,  function     ($pop)    {
consume jobs from:
----------------Page (211) Break----------------
213
process detects a specific amount of memory is allocated to it.
--memory
Using the                        option, you can instruct the worker to exit once the PHP
php artisan queue:work --memory=128
memory
processing jobs even when the application is down for maintenance.
--force
new jobs by default. Using the                                   option instructs the workers to keep
When your application is in maintenance mode, workers will stop picking up
php artisan queue:work --force
force
of seconds.
This option instructs the worker to exit after running for a specified number
php artisan queue:work --max-time=3600
max-time
of jobs.
This option instructs the worker to exit after processing a specified number
php artisan queue:work --max-jobs=1000
max-jobs
those workers to exit once the queue is clear of jobs.
It comes handy when you start workers with an autoscaling script and want
----------------Page (212) Break----------------
214
may run. After this duration, the worker will terminate the job and exit.
--timeout
Using                       , you may specify the maximum number of seconds a job
php artisan queue:work --timeout=60
timeout
php artisan queue:work --backoff=30,60,300,900
how many times the job was attempted:
You can also specify an array of values to have a different delay based on
the jobs with no delay.
delay when releasing failed jobs back to the queue. By default, it releases
--backoff
The worker uses the specified value in the                                               command option as a
php artisan queue:work --backoff=0
backoff
worker to sleep before trying to pick up jobs again.
--sleep
You may use the                             option to configure a different duration for the
will sleep for 3 seconds by default to avoid using all available CPU cycles.
When no jobs are found in the queues assigned to this worker, the worker
php artisan queue:work --sleep=1
sleep
workers will keep running without issues.
Clearing the memory before reaching the memory limit ensures your
----------------Page (213) Break----------------
215
tries.
0
You can configure a job to retry indefinitely by providing                                       as the number of
inspection.
failed_jobs
considered as failed and will be put in the                                                  database table for
--tries
the                  option. After the job consumes all the attempts, it will be
When a job fails, it will be attempted for the number of times specified in
php artisan queue:work --tries=3
tries
----------------Page (214) Break----------------
216
You can also set an array:
}
      return    30 ;
{
public    function     backoff   ()
Or a method:
public    $backoff =       30 ;
$backoff
that using a                        publish property:
job as a delay when releasing the job back to the queue. You can configure
When the job fails, the worker is going to use the backoff specified in the
backoff
Similarly, you can specify the queue the job should be pushed to.
public $queue = 'notifications';
queue
$connection
using the                              public property.
You can explicitly set the connection a specific job should be pushed to by
public    $connection =        'redis'   ;
connection
Job Configurations
----------------Page (215) Break----------------
217
method:
retryUntil                                           retryUntil
You can add                               as a public property on the job class or a 
future.
instructs the worker to keep retrying the job until a certain time in the
$retryUntil
Instead of retrying for a limited number of times, using 
public    $retryUntil =        1595049236     ;
retryUntil
tries.
0
You can configure a job to retry indefinitely by providing                                       as the number of
inspection.
failed_jobs
considered as failed and will be put in the                                                  database table for
$tries
the                property. After the job consumes all the retries, it will be
When a job fails, it will be attempted for the number of times specified in
public    $tries =      3;
tries
that time passes, the worker is going to terminate the job and exit.
This sets the maximum duration, in seconds, the job is allowed to run. After
public    $timeout =       60 ;
timeout
public    $backoff = [      30 ,  60 ,  300 ,  900 ];
----------------Page (216) Break----------------
218
the jobs in the chain will not run.
Warning:         If a job with a missing model is part of a chain, the rest of
throwing an exception.
to ignore any missing models and delete the job from the queue without
$deleteWhenMissingModels = true
Using                                                                   on the job class will instruct Laravel
ModelNotFoundException
 exception.
payload, it's going to fail the job immediately—it will not be retried—with a
By default, if Laravel couldn't find the model while unserializing the Job
the job constructor.
Laravel will handle storing pointers to eloquent models that are passed to
Illuminate\Queue\SerializesModels
When the                                                                          trait is added to a job class,
public    $deleteWhenMissingModels =               true  ;
deleteWhenMissingModels
until a specific number of seconds passes.
$delay
A               public property instructs the worker to delay processing the job
public    $delay =      300 ;
delay
}
      return    now()->addDay();
{
public    function     retryUntil     ()
----------------Page (217) Break----------------
219
processed which will lead to the job being processed multiple times.
be released back to the queue while another instance of it is still being
the worker or any job-specific timeout. If you don't do that, a job may
Warning:         Make sure this value is greater than the timeout you set for
another worker can pick it up.
so if a job got stuck while processing, it gets released back automatically so
before it's released back to the queue. Laravel has this mechanism in place
reserved
This value represents the number of seconds a job will remain 
],
      'retry_after'       =>   90 ,
'connection'       => [
retry_after
queue a worker will process jobs from.
This is the default queue jobs will be dispatched to, it's also the default
],
      'queue'    => env(    'DEFAULT_QUEUE'       ,  'default'    ),
'connection'       => [
queue
as Redis, database, or SQS.
configuration file. Each queue connection uses a specific queue store; such
config/queue.php
You may configure multiple connections in the 
Connection Configurations
----------------Page (218) Break----------------
220
connection.
connection once and wait until a job is available before it closes the
keep pulling from the queue until a job is available. Laravel will open the
This could be useful to save time, CPU, and networking resources needed to
seconds.
connection open and wait for jobs to be available for the set number of
it's disabled by default. If configured, it'll keep the Redis/Beanstalkd
This configuration is valid only for the Redis and Beanstalkd connections and
],
      'block_for'      =>   10 ,
'connection'       => [
block_for
----------------Page (219) Break----------------
221
php artisan horizon
By default, the horizon process,                                                          , will wait for all
'fast_termination'          =>   false  ,
fast_termination
memory before it gets removed automatically to free the server memory.
trim
Using             , you can specify the number of seconds to keep every metric in
valuable server memory.
and those that were processed. This data is stored in Redis so it's occupying
Horizon collects different metrics and information on jobs that are running
],
      'monitored'      =>   10080  ,
      'failed'     =>   10080  ,
      'recent_failed'        =>   10080  ,
      'pending'     =>   10080  ,
      'completed'      =>   10080  ,
      'recent'     =>   10080  ,
'trim'    => [
trim
processes.
horizon process. This is different from the memory limit of the worker
This configuration sets the maximum memory that may be consumed by the
'memory_limit'        =>   64 ,
memory_limit
Horizon Configurations
----------------Page (220) Break----------------
222
each time Horizon scales the workers pool.
This key sets the maximum number of worker processes to add or remove
],
    ],
        ],
                  'balanceMaxShift'         =>   5,
            'supervisor-1'        => [
      'environment'       => [
 'environments'        => [
supervisor.balanceMaxShift
more information on the different strategies in                                 this guide      .
This configuration key sets the balancing strategy for Horizon. You can find
],
    ],
        ],
                  'balance'     =>   'simple'    ,
            'supervisor-1'        => [
      'environment'       => [
 'environments'        => [
supervisor.balance
now start while the old worker processes are still finishing jobs in hand.
sending the termination signal to the workers. A new horizon process can
fast_termination           true
When you set                                            to          , the horizon process will exit after
processing new jobs.
workers will not start until these workers exit which may cause a delay in
If there are workers in the middle of processing a long-running job, new
all existing workers exit before it can start a new horizon process.
workers to exit before it exits. This means Supervisor is going to wait until
----------------Page (221) Break----------------
223
more priority.
Setting a value above 0 means the process is "nice," it gives other processes
process a lower priority so the HTTP server can continue serving requests.
prioritizing processes. In this scenario, you'd want to give your horizon
and the CPU consumption reaches 100%, the operating system will start
If you run your horizon workers and your HTTP server on the same machine
],
    ],
        ],
                  'nice'    =>   5,
            'supervisor-1'        => [
      'environment'       => [
 'environments'        => [
supervisor.nice
action.
balanceCooldown
 sets the number of seconds to wait between each scaling
],
    ],
        ],
                  'balanceCooldown'         =>   1,
            'supervisor-1'        => [
      'environment'       => [
 'environments'        => [
supervisor.balanceMaxShift
----------------Page (222) Break----------------
224
can.
links—@themsaid on Twitter—and I will help spread the word as much as I
and how you manage to deal with them by using queued jobs. Send me
Write a blog post, a GitHub gist, or a tweet about the challenges you face
I hope you also consider telling other developers about your own stories.
deal with them.
you stories about interesting problems he met, and how he managed to
hope you feel it as a chat you had with a fellow developer, who kept telling
Rather than seeing the time spent on reading this book as school time, I
systems that use queues is the ultimate success of the book.
To me, having you say "I've seen this before!" while designing or debugging
challenges.
how you can avoid common issues, and how to overcome various
My goal from writing this book is to show you what you can do with queues,
leaving the HTTP store clerks agile enough to serve more customers.
benefit from hiring workers to do the extra work in the background, while
The simplicity of Laravel's queue system made it easier for developers to
ahead.
Laravel is unique in so many ways, but it's queue system makes it light-years
know the value Laravel added with its queue system.
If you have used a PHP-based queue system before Laravel, you already
business logic in multiple processes was very difficult. Until Laravel came...
development. But, for many years, writing PHP programs that execute
made it the most popular language in the world of backend web
The predictable and simple behavior of sequential code execution in PHP
Closing
----------------Page (223) Break----------------
225
—Mohamed Said, August 2020
friendly.
working on the book, but also for editing parts of it and making it beginner
I also want to thank my wife, not only because she supported me while
interesting queue-related challenges they had and also proofread the book.
Finally, I'd like to thank my friends and colleagues who shared the
----------------Page (224) Break----------------
